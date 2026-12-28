package com.strength50plus.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ClipData
import android.content.ContentValues
import android.content.Intent
import android.graphics.Color
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.speech.tts.Voice
import android.util.Base64
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import org.json.JSONObject
import java.io.File
import java.util.Locale
import kotlin.concurrent.thread
import kotlin.math.PI
import kotlin.math.min
import kotlin.math.sin

class MainActivity : TauriActivity() {
  private var activeWebView: WebView? = null
  private var tts: TextToSpeech? = null
  private var ttsReady: Boolean = false
  private var ttsInitFailed: Boolean = false
  private var ttsGeneration: Int = 0
  private var pendingSpeech: PendingSpeech? = null
  private var lastLangTag: String = ""
  private var currentTtsEnginePkg: String? = null
  private var lastKnownSystemDefaultTtsPkg: String? = null
  private var triedGoogleFallback: Boolean = false
  @Volatile private var ttsStatusCache: Map<String, String> = emptyMap()
  private val supportedLangTags = listOf("zh-TW", "en-US", "ja-JP", "zh-CN")
  private var mediaPlayer: MediaPlayer? = null

  private data class PendingSpeech(
    val text: String,
    val rate: Float,
    val interrupt: Boolean,
    val langTag: String
  )

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)

    val rootView = findViewById<View>(android.R.id.content)
    rootView?.setBackgroundColor(Color.parseColor("#FAF7F0"))
    window.decorView.setBackgroundColor(Color.parseColor("#FAF7F0"))
    val controller = WindowInsetsControllerCompat(window, window.decorView)
    controller.isAppearanceLightStatusBars = true
    controller.isAppearanceLightNavigationBars = true

    if (rootView != null) {
      ViewCompat.setOnApplyWindowInsetsListener(rootView) { view, insets ->
        val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
        view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
        insets
      }
      ViewCompat.requestApplyInsets(rootView)
    }

    lastKnownSystemDefaultTtsPkg = readSystemDefaultTtsPkg()
    initTts()
  }

  private fun readSystemDefaultTtsPkg(): String? {
    return try {
      Settings.Secure.getString(contentResolver, "tts_default_synth")?.takeIf { it.isNotBlank() }
    } catch (_: Exception) {
      null
    }
  }

  private val googleTtsPkg = "com.google.android.tts"

  private fun hasGoogleTtsEngine(engine: TextToSpeech): Boolean {
    return try {
      engine.engines.any { it.name == googleTtsPkg }
    } catch (_: Exception) {
      false
    }
  }

  private fun currentEngineLabel(engine: TextToSpeech): String {
    return try {
      val pkg = currentTtsEnginePkg ?: engine.defaultEngine ?: ""
      engine.engines.firstOrNull { it.name == pkg }?.label ?: pkg
    } catch (_: Exception) {
      currentTtsEnginePkg ?: ""
    }
  }

  private fun matchesLocalePrefix(voiceLocale: Locale, langTag: String): Int {
    val norm = voiceLocale.toLanguageTag().lowercase(Locale.ROOT).replace('_', '-')
    val lang = voiceLocale.language.lowercase(Locale.ROOT)
    val country = voiceLocale.country.uppercase(Locale.ROOT)
    return when {
      langTag.startsWith("en", ignoreCase = true) -> when {
        norm == "en-us" -> 3
        lang == "en" -> 2
        else -> 0
      }
      langTag.startsWith("ja", ignoreCase = true) -> when {
        norm == "ja-jp" -> 3
        lang == "ja" -> 2
        else -> 0
      }
      langTag.equals("zh-CN", ignoreCase = true) -> when {
        norm == "zh-cn" || norm.startsWith("zh-hans") || norm.startsWith("cmn-hans") -> 3
        lang == "zh" && (country == "CN" || country == "SG") -> 2
        lang == "cmn" && country == "CN" -> 2
        else -> 0
      }
      else -> when {
        // 明確排除粵語／港澳語音，避免僅裝粵語語音包時誤判繁中國語可用
        country == "HK" || country == "MO" || norm.startsWith("yue") -> 0
        norm == "zh-tw" || norm.startsWith("zh-hant-tw") || norm.startsWith("cmn-hant-tw") -> 4
        norm.startsWith("zh-hant") || norm.startsWith("cmn-hant") -> 3
        lang == "zh" && country == "TW" -> 2
        lang == "cmn" && country == "TW" -> 2
        else -> 0
      }
    }
  }

  private fun pickBestInstalledVoice(engine: TextToSpeech, langTag: String): Voice? {
    return try {
      val allVoices = engine.voices ?: return null
      // 嚴格排除 NOT_INSTALLED 與需連網語音，確保離線環境真實可用
      allVoices
        .filter { v ->
          val features = v.features ?: emptySet()
          !features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) &&
            !v.isNetworkConnectionRequired &&
            matchesLocalePrefix(v.locale, langTag) > 0
        }
        .sortedWith(
          compareByDescending<Voice> { matchesLocalePrefix(it.locale, langTag) }
            .thenByDescending { it.quality }
            .thenBy { it.latency }
        )
        .firstOrNull()
    } catch (_: Exception) {
      null
    }
  }

  private fun localeCandidates(langTag: String): List<Locale> {
    // 移除 zh-TW/zh-CN 尾端泛用 Locale.CHINESE，避免誤將簡中/繁中互相判定為已支援
    return when {
      langTag.startsWith("en", ignoreCase = true) -> listOf(
        Locale.forLanguageTag("en-US"),
        Locale.US,
        Locale.ENGLISH
      )
      langTag.startsWith("ja", ignoreCase = true) -> listOf(
        Locale.forLanguageTag("ja-JP"),
        Locale.JAPAN,
        Locale.JAPANESE
      )
      langTag.equals("zh-CN", ignoreCase = true) -> listOf(
        Locale.forLanguageTag("zh-CN"),
        Locale.forLanguageTag("zh-Hans-CN"),
        Locale.SIMPLIFIED_CHINESE,
        Locale.CHINA
      )
      else -> listOf(
        Locale.forLanguageTag("zh-TW"),
        Locale.forLanguageTag("zh-Hant-TW"),
        Locale.TAIWAN,
        Locale.TRADITIONAL_CHINESE
      )
    }
  }

  private fun buildStatusJson(
    ready: Boolean,
    supported: Boolean,
    missingData: Boolean,
    initFailed: Boolean,
    enginePkg: String,
    engineLabel: String,
    hasGoogleTts: Boolean
  ): String {
    return JSONObject()
      .put("ready", ready)
      .put("supported", supported)
      .put("missingData", missingData)
      .put("initFailed", initFailed)
      .put("enginePackage", enginePkg)
      .put("engineLabel", engineLabel)
      .put("hasGoogleTts", hasGoogleTts)
      .toString()
  }

  private fun refreshTtsStatusCacheOnUi() {
    val engine = tts
    if (engine == null || !ttsReady) {
      val json = buildStatusJson(
        ready = false,
        supported = false,
        missingData = false,
        initFailed = ttsInitFailed,
        enginePkg = currentTtsEnginePkg ?: "",
        engineLabel = "",
        hasGoogleTts = false
      )
      ttsStatusCache = supportedLangTags.associateWith { json }
      return
    }
    val pkg = currentTtsEnginePkg ?: ""
    val label = currentEngineLabel(engine)
    val hasGoogle = hasGoogleTtsEngine(engine)
    val map = mutableMapOf<String, String>()
    for (tag in supportedLangTags) {
      val (supported, missingData) = checkTtsSupport(engine, tag)
      map[tag] = buildStatusJson(
        ready = true,
        supported = supported,
        missingData = missingData,
        initFailed = false,
        enginePkg = pkg,
        engineLabel = label,
        hasGoogleTts = hasGoogle
      )
    }
    ttsStatusCache = map
  }

  private fun initTts(preferredEnginePkg: String? = null) {
    ttsGeneration += 1
    val myGen = ttsGeneration
    ttsReady = false
    ttsInitFailed = false
    lastLangTag = ""
    refreshTtsStatusCacheOnUi()

    val oldEngine = tts
    if (oldEngine != null) {
      try {
        oldEngine.stop()
        oldEngine.shutdown()
      } catch (_: Exception) {
      }
      tts = null
    }

    var localRef: TextToSpeech? = null
    val listener = TextToSpeech.OnInitListener { status ->
      runOnUiThread {
        // 避免快速連續重建時，舊實例的回呼覆蓋新實例狀態
        if (myGen != ttsGeneration) {
          try {
            localRef?.shutdown()
          } catch (_: Exception) {
          }
          return@runOnUiThread
        }

        if (status != TextToSpeech.SUCCESS) {
          if (preferredEnginePkg == null && !triedGoogleFallback) {
            triedGoogleFallback = true
            initTts(googleTtsPkg)
          } else {
            ttsInitFailed = true
            pendingSpeech = null
            refreshTtsStatusCacheOnUi()
          }
          return@runOnUiThread
        }

        val engine = localRef ?: tts ?: return@runOnUiThread
        currentTtsEnginePkg = preferredEnginePkg ?: try {
          engine.defaultEngine
        } catch (_: Exception) {
          null
        }

        // 統一走 USAGE_MEDIA，避免部分舊機型將導航輔助音軌單獨靜音
        val speechAttrs = AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_MEDIA)
          .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
          .build()
        engine.setAudioAttributes(speechAttrs)

        val targetLang = pendingSpeech?.langTag ?: "zh-TW"
        val applied = applyTtsLocale(engine, targetLang)
        if (!applied && !triedGoogleFallback && currentTtsEnginePkg != googleTtsPkg && hasGoogleTtsEngine(engine)) {
          triedGoogleFallback = true
          initTts(googleTtsPkg)
          return@runOnUiThread
        }

        if (applied) {
          lastLangTag = targetLang
        }
        ttsReady = true
        ttsInitFailed = false
        refreshTtsStatusCacheOnUi()

        pendingSpeech?.let { item ->
          pendingSpeech = null
          speakInternal(item.text, item.rate, item.interrupt, item.langTag)
        }
      }
    }

    val created = try {
      if (!preferredEnginePkg.isNullOrBlank()) {
        TextToSpeech(this, listener, preferredEnginePkg)
      } else {
        TextToSpeech(this, listener)
      }
    } catch (_: Exception) {
      if (!preferredEnginePkg.isNullOrBlank()) {
        try {
          TextToSpeech(this, listener)
        } catch (_: Exception) {
          null
        }
      } else {
        null
      }
    }
    localRef = created
    tts = created
    if (created == null) {
      ttsInitFailed = true
      refreshTtsStatusCacheOnUi()
    }
  }

  override fun onResume() {
    super.onResume()
    // 偵測使用者是否在系統設定中切換了預設 TTS 引擎；若有變更則重建引擎並重置 fallback
    val latestDefaultPkg = readSystemDefaultTtsPkg()
    if (latestDefaultPkg != lastKnownSystemDefaultTtsPkg) {
      lastKnownSystemDefaultTtsPkg = latestDefaultPkg
      triedGoogleFallback = false
      initTts()
    } else {
      refreshTtsStatusCacheOnUi()
    }
  }

  private fun applyTtsLocale(engine: TextToSpeech, langTag: String): Boolean {
    // 優先遍歷 engine.voices 挑選已安裝的離線語音包（改善 Android 8/9 選錯網路語音導致靜音）
    val allVoices = try {
      engine.voices
    } catch (_: Exception) {
      null
    }
    val bestVoice = pickBestInstalledVoice(engine, langTag)
    if (bestVoice != null) {
      val voiceRes = try {
        engine.setVoice(bestVoice)
      } catch (_: Exception) {
        TextToSpeech.ERROR
      }
      if (voiceRes != TextToSpeech.ERROR && voiceRes != TextToSpeech.LANG_MISSING_DATA && voiceRes != TextToSpeech.LANG_NOT_SUPPORTED) {
        return true
      }
    }

    // 若引擎可列舉語音清單，但該語系完全無離線已安裝語音（可能僅有網路語音），嚴格回傳 false
    if (allVoices != null && allVoices.isNotEmpty()) {
      return false
    }

    for (loc in localeCandidates(langTag)) {
      val res = try {
        engine.setLanguage(loc)
      } catch (_: Exception) {
        TextToSpeech.LANG_NOT_SUPPORTED
      }
      if (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED && res != TextToSpeech.ERROR) {
        return true
      }
    }
    return false
  }

  private fun checkTtsSupport(engine: TextToSpeech, langTag: String): Pair<Boolean, Boolean> {
    val allVoices = try {
      engine.voices
    } catch (_: Exception) {
      null
    }
    if (pickBestInstalledVoice(engine, langTag) != null) {
      return true to false
    }
    // 引擎支援列舉 voices 但找不到符合的離線語音時，不再退回 isLanguageAvailable 誤判為已支援
    if (allVoices != null && allVoices.isNotEmpty()) {
      return false to true
    }
    var missingData = false
    for (loc in localeCandidates(langTag)) {
      val avail = try {
        engine.isLanguageAvailable(loc)
      } catch (_: Exception) {
        TextToSpeech.LANG_NOT_SUPPORTED
      }
      if (avail >= TextToSpeech.LANG_AVAILABLE) {
        return true to false
      }
      if (avail == TextToSpeech.LANG_MISSING_DATA) {
        missingData = true
      }
    }
    return false to missingData
  }

  private fun speakInternal(
    text: String,
    rate: Float,
    interrupt: Boolean,
    langTag: String = "zh-TW"
  ) {
    val engine = tts ?: run {
      pendingSpeech = PendingSpeech(text, rate, interrupt, langTag)
      initTts()
      return
    }
    if (!ttsReady) {
      pendingSpeech = PendingSpeech(text, rate, interrupt, langTag)
      return
    }
    try {
      if (langTag != lastLangTag) {
        val ok = applyTtsLocale(engine, langTag)
        if (!ok && !triedGoogleFallback && currentTtsEnginePkg != googleTtsPkg && hasGoogleTtsEngine(engine)) {
          triedGoogleFallback = true
          pendingSpeech = PendingSpeech(text, rate, interrupt, langTag)
          initTts(googleTtsPkg)
          return
        }
        if (!ok) {
          // 若目標語系確定不可用，不硬以上一個語言亂念，改更新快取讓 UI 顯示下載提示
          refreshTtsStatusCacheOnUi()
          return
        }
        lastLangTag = langTag
        refreshTtsStatusCacheOnUi()
      }
      engine.setSpeechRate(rate.coerceIn(0.6f, 1.5f))
      engine.setPitch(1.02f)
      val queueMode = if (interrupt) TextToSpeech.QUEUE_FLUSH else TextToSpeech.QUEUE_ADD
      engine.speak(text, queueMode, null, "coach_${System.currentTimeMillis()}")
    } catch (_: Exception) {
    }
  }

  @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    activeWebView = webView
    webView.settings.mediaPlaybackRequiresUserGesture = false
    webView.addJavascriptInterface(AndroidNativeBridge(), "AndroidNative")
  }

  private fun queryDisplayName(uri: Uri): String {
    try {
      contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
        if (cursor.moveToFirst()) {
          val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
          if (idx >= 0) {
            val raw = cursor.getString(idx) ?: "手機音樂"
            return raw.replace(Regex("\\.[^.]+$"), "")
          }
        }
      }
    } catch (_: Exception) {
    }
    return "手機音樂"
  }

  /** 查詢文件顯示名稱並保留副檔名（供備份匯出結果回報使用） */
  private fun queryRawDisplayName(uri: Uri): String? {
    try {
      contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
        if (cursor.moveToFirst()) {
          val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
          if (idx >= 0) {
            return cursor.getString(idx)?.takeIf { it.isNotBlank() }
          }
        }
      }
    } catch (_: Exception) {
    }
    return null
  }

  /** 過濾檔名中的路徑分隔符號與不安全字元 */
  private fun sanitizeFileName(raw: String, fallback: String): String {
    val base = raw
      .substringAfterLast('/')
      .substringAfterLast('\\')
      .replace(Regex("[^A-Za-z0-9._-]"), "_")
      .trim('.')
    return if (base.isBlank()) fallback else base
  }

  /** 將原生處理結果安全派送回 WebView JavaScript 全域回呼 */
  private fun dispatchJsCallback(callbackName: String, payload: JSONObject) {
    runOnUiThread {
      val escaped = JSONObject.quote(payload.toString())
      activeWebView?.evaluateJavascript(
        "window.$callbackName && window.$callbackName(JSON.parse($escaped));",
        null
      )
    }
  }

  /** Android 10+ 透過 Scoped Storage 將圖卡同步儲存至系統相簿（免額外權限） */
  private fun savePngToGalleryIfSupported(fileName: String, pngBytes: ByteArray): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      return false
    }
    val values = ContentValues().apply {
      put(MediaStore.Images.Media.DISPLAY_NAME, fileName)
      put(MediaStore.Images.Media.MIME_TYPE, "image/png")
      put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/50PlusStrength")
      put(MediaStore.Images.Media.IS_PENDING, 1)
    }
    val uri = try {
      contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
    } catch (_: Exception) {
      null
    } ?: return false

    return try {
      val stream = contentResolver.openOutputStream(uri)
        ?: throw IllegalStateException("無法開啟相簿寫入串流")
      stream.use { it.write(pngBytes) }
      val doneValues = ContentValues().apply {
        put(MediaStore.Images.Media.IS_PENDING, 0)
      }
      contentResolver.update(uri, doneValues, null, null)
      true
    } catch (_: Exception) {
      try {
        contentResolver.delete(uri, null, null)
      } catch (_: Exception) {
      }
      false
    }
  }

  /** 清理快取目錄中的舊檔案，僅保留最近幾筆 */
  private fun cleanupOldFiles(dir: File, keepCount: Int = 10) {
    try {
      val files = dir.listFiles()?.filter { it.isFile } ?: return
      if (files.size <= keepCount) return
      files
        .sortedByDescending { it.lastModified() }
        .drop(keepCount)
        .forEach { it.delete() }
    } catch (_: Exception) {
    }
  }

  inner class AndroidNativeBridge {
    @JavascriptInterface
    fun isAvailable(): Boolean = true

    @JavascriptInterface
    fun speak(text: String, rate: Float, interrupt: Boolean) {
      if (text.isBlank()) return
      runOnUiThread {
        speakInternal(text, rate, interrupt, "zh-TW")
      }
    }

    @JavascriptInterface
    fun speakWithLang(text: String, rate: Float, interrupt: Boolean, langTag: String) {
      if (text.isBlank()) return
      runOnUiThread {
        speakInternal(text, rate, interrupt, langTag)
      }
    }

    @JavascriptInterface
    fun stopSpeak() {
      runOnUiThread {
        pendingSpeech = null
        try {
          tts?.stop()
        } catch (_: Exception) {
        }
      }
    }

    @JavascriptInterface
    fun getTtsStatus(langTag: String): String {
      // 僅讀取 UI 執行緒更新之執行緒安全快取，避免併發存取 TextToSpeech
      val cached = ttsStatusCache[langTag]
      if (cached != null) return cached
      val fallbackKey = when {
        langTag.startsWith("en", ignoreCase = true) -> "en-US"
        langTag.startsWith("ja", ignoreCase = true) -> "ja-JP"
        langTag.equals("zh-CN", ignoreCase = true) -> "zh-CN"
        else -> "zh-TW"
      }
      return ttsStatusCache[fallbackKey] ?: buildStatusJson(
        ready = false,
        supported = false,
        missingData = false,
        initFailed = ttsInitFailed,
        enginePkg = currentTtsEnginePkg ?: "",
        engineLabel = "",
        hasGoogleTts = false
      )
    }

    @JavascriptInterface
    fun installTtsData(): Boolean {
      val targetPkg = currentTtsEnginePkg
        ?: if (tts?.let { hasGoogleTtsEngine(it) } == true) googleTtsPkg else null
      val candidates = mutableListOf<Intent>()
      if (!targetPkg.isNullOrBlank()) {
        candidates.add(Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).setPackage(targetPkg))
      }
      candidates.add(Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA))
      candidates.add(Intent("com.android.settings.TTS_SETTINGS"))
      val resolved = candidates.firstOrNull {
        try {
          it.resolveActivity(packageManager) != null
        } catch (_: Exception) {
          false
        }
      } ?: return false
      runOnUiThread {
        try {
          startActivity(resolved)
        } catch (_: Exception) {
        }
      }
      return true
    }

    @JavascriptInterface
    fun openTtsSettings(): Boolean {
      val candidates = listOf(
        Intent("com.android.settings.TTS_SETTINGS"),
        Intent(Settings.ACTION_SETTINGS)
      )
      val resolved = candidates.firstOrNull {
        try {
          it.resolveActivity(packageManager) != null
        } catch (_: Exception) {
          false
        }
      } ?: return false
      runOnUiThread {
        try {
          startActivity(resolved)
        } catch (_: Exception) {
        }
      }
      return true
    }

    @JavascriptInterface
    fun playTone(freqHz: Double, durationMs: Int, volume: Float) {
      val safeDur = durationMs.coerceIn(40, 1200)
      val safeVol = volume.coerceIn(0.02f, 0.8f)
      thread(start = true) {
        var track: AudioTrack? = null
        try {
          val sampleRate = 44100
          val numSamples = (sampleRate * safeDur) / 1000
          val samples = ShortArray(numSamples)
          val fadeSamples = min(numSamples / 4, (sampleRate * 0.02).toInt())

          for (i in 0 until numSamples) {
            val env = when {
              i < fadeSamples -> i.toDouble() / fadeSamples.coerceAtLeast(1)
              i > numSamples - fadeSamples -> (numSamples - i).toDouble() / fadeSamples.coerceAtLeast(1)
              else -> 1.0
            }
            val wave = sin(2.0 * PI * freqHz * i / sampleRate)
            samples[i] = (wave * env * Short.MAX_VALUE * safeVol).toInt().toShort()
          }

          val attrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
          val format = AudioFormat.Builder()
            .setSampleRate(sampleRate)
            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
            .build()

          track = AudioTrack.Builder()
            .setAudioAttributes(attrs)
            .setAudioFormat(format)
            .setBufferSizeInBytes(samples.size * 2)
            .setTransferMode(AudioTrack.MODE_STATIC)
            .build()

          track.write(samples, 0, samples.size)
          track.play()
          Thread.sleep((safeDur + 35).toLong())
        } catch (_: Exception) {
        } finally {
          try {
            track?.stop()
          } catch (_: Exception) {
          }
          try {
            track?.release()
          } catch (_: Exception) {
          }
        }
      }
    }

    @JavascriptInterface
    fun setKeepScreenOn(enable: Boolean) {
      runOnUiThread {
        try {
          if (enable) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
          } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
          }
        } catch (_: Exception) {
        }
      }
    }

    @JavascriptInterface
    fun pickLocalMusic() {
      runOnUiThread {
        try {
          val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "audio/*"
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
          }
          launchActivityForResult(intent) { result ->
            val uri = if (result?.resultCode == Activity.RESULT_OK) result.data?.data else null
            if (uri == null) {
              dispatchJsCallback(
                "__onAndroidMusicPicked",
                JSONObject().put("cancelled", true)
              )
              return@launchActivityForResult
            }
            try {
              contentResolver.takePersistableUriPermission(
                uri,
                Intent.FLAG_GRANT_READ_URI_PERMISSION
              )
            } catch (_: Exception) {
            }
            val title = queryDisplayName(uri)
            val payload = JSONObject().apply {
              put("title", title)
              put("uri", uri.toString())
            }
            dispatchJsCallback("__onAndroidMusicPicked", payload)
          }
        } catch (_: Exception) {
        }
      }
    }

    @JavascriptInterface
    fun playLocalMusic(uriStr: String, volume: Float) {
      val trimmed = uriStr.trim()
      // 僅允許 Android content:// 安全本機檔案 URI
      if (!trimmed.startsWith("content://")) {
        dispatchJsCallback(
          "__onAndroidMusicError",
          JSONObject().put("message", "不支援的音樂 URI 格式")
        )
        return
      }
      runOnUiThread {
        try {
          mediaPlayer?.release()
          mediaPlayer = null
          val safeVol = volume.coerceIn(0.05f, 1.0f)
          val mp = MediaPlayer()
          mediaPlayer = mp
          mp.apply {
            setAudioAttributes(
              AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build()
            )
            setDataSource(this@MainActivity, Uri.parse(trimmed))
            isLooping = true
            setVolume(safeVol, safeVol)
            setOnPreparedListener { readyMp ->
              if (readyMp === mediaPlayer) {
                try {
                  readyMp.start()
                } catch (startEx: Exception) {
                  mediaPlayer = null
                  try {
                    readyMp.release()
                  } catch (_: Exception) {
                  }
                  dispatchJsCallback(
                    "__onAndroidMusicError",
                    JSONObject().put("message", startEx.message ?: "啟動播放失敗")
                  )
                }
              } else {
                try {
                  readyMp.release()
                } catch (_: Exception) {
                }
              }
            }
            setOnErrorListener { failedMp, what, extra ->
              if (failedMp === mediaPlayer) {
                mediaPlayer = null
                dispatchJsCallback(
                  "__onAndroidMusicError",
                  JSONObject().put("message", "音樂播放失敗（$what/$extra）")
                )
              }
              try {
                failedMp.release()
              } catch (_: Exception) {
              }
              true
            }
            prepareAsync()
          }
        } catch (ex: Exception) {
          try {
            mediaPlayer?.release()
          } catch (_: Exception) {
          }
          mediaPlayer = null
          dispatchJsCallback(
            "__onAndroidMusicError",
            JSONObject().put("message", ex.message ?: "無法讀取本機音樂檔案")
          )
        }
      }
    }

    @JavascriptInterface
    fun pauseLocalMusic() {
      runOnUiThread {
        try {
          mediaPlayer?.let {
            if (it.isPlaying) it.pause()
          }
        } catch (_: Exception) {
        }
      }
    }

    @JavascriptInterface
    fun stopLocalMusic() {
      runOnUiThread {
        try {
          mediaPlayer?.stop()
        } catch (_: Exception) {
        }
        try {
          mediaPlayer?.release()
        } catch (_: Exception) {
        }
        mediaPlayer = null
      }
    }

    @JavascriptInterface
    fun setMusicVolume(volume: Float) {
      runOnUiThread {
        try {
          val safeVol = volume.coerceIn(0.05f, 1.0f)
          mediaPlayer?.setVolume(safeVol, safeVol)
        } catch (_: Exception) {
        }
      }
    }

    @JavascriptInterface
    fun openSystemMusicApp() {
      runOnUiThread {
        try {
          val musicIntent = Intent.makeMainSelectorActivity(
            Intent.ACTION_MAIN,
            Intent.CATEGORY_APP_MUSIC
          )
          musicIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          startActivity(musicIntent)
        } catch (_: Exception) {
          // 保持完全離線，不再開啟外部網頁
        }
      }
    }

    /** 透過 Android SAF 檔案儲存選擇器匯出 JSON 備份檔（失敗時改走分享面板） */
    @JavascriptInterface
    fun exportBackupJson(filename: String, jsonContent: String) {
      val cleaned = sanitizeFileName(filename, "50plus-backup.json")
      val safeName = if (cleaned.endsWith(".json", ignoreCase = true)) cleaned else "$cleaned.json"
      val bytes = jsonContent.toByteArray(Charsets.UTF_8)

      runOnUiThread {
        try {
          val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "application/json"
            putExtra(Intent.EXTRA_TITLE, safeName)
          }
          launchActivityForResult(intent) { result ->
            val uri = if (result?.resultCode == Activity.RESULT_OK) result.data?.data else null
            if (uri == null) {
              dispatchJsCallback(
                "__onAndroidBackupExported",
                JSONObject().put("status", "cancelled")
              )
              return@launchActivityForResult
            }

            thread(start = true) {
              try {
                // 優先使用 "wt" 模式清空覆寫既有檔案，部分 Provider 不支援時退回預設模式
                val outStream = try {
                  contentResolver.openOutputStream(uri, "wt")
                } catch (_: Exception) {
                  null
                } ?: contentResolver.openOutputStream(uri)
                  ?: throw IllegalStateException("無法開啟目標檔案寫入串流")

                outStream.use { it.write(bytes) }
                val actualName = queryRawDisplayName(uri) ?: safeName
                dispatchJsCallback(
                  "__onAndroidBackupExported",
                  JSONObject()
                    .put("status", "saved")
                    .put("filename", actualName)
                )
              } catch (ex: Exception) {
                dispatchJsCallback(
                  "__onAndroidBackupExported",
                  JSONObject()
                    .put("status", "error")
                    .put("message", ex.message ?: "寫入備份檔失敗")
                )
              }
            }
          }
        } catch (_: Exception) {
          // 少數精簡系統無 DocumentsUI 時，寫入快取並透過系統分享面板傳出
          thread(start = true) {
            try {
              // 對齊 file_paths.xml 僅開放的 cache-path 目錄 backups/
              val dir = File(cacheDir, "backups").apply { mkdirs() }
              val outFile = File(dir, safeName)
              outFile.writeBytes(bytes)
              cleanupOldFiles(dir, 10)
              val contentUri = FileProvider.getUriForFile(
                this@MainActivity,
                "${applicationContext.packageName}.fileprovider",
                outFile
              )
              runOnUiThread {
                try {
                  val shareIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "application/json"
                    putExtra(Intent.EXTRA_STREAM, contentUri)
                    putExtra(Intent.EXTRA_SUBJECT, safeName)
                    clipData = ClipData.newUri(contentResolver, safeName, contentUri)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                  }
                  val chooser = Intent.createChooser(shareIntent, safeName).apply {
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                  }
                  startActivity(chooser)
                  dispatchJsCallback(
                    "__onAndroidBackupExported",
                    JSONObject()
                      .put("status", "shared")
                      .put("filename", safeName)
                  )
                } catch (shareEx: Exception) {
                  dispatchJsCallback(
                    "__onAndroidBackupExported",
                    JSONObject()
                      .put("status", "error")
                      .put("message", shareEx.message ?: "開啟分享失敗")
                  )
                }
              }
            } catch (ex: Exception) {
              dispatchJsCallback(
                "__onAndroidBackupExported",
                JSONObject()
                  .put("status", "error")
                  .put("message", ex.message ?: "無法建立備份檔")
              )
            }
          }
        }
      }
    }

    /** 儲存打卡圖卡至相簿（Android 10+）並透過 FileProvider 開啟系統分享面板 */
    @JavascriptInterface
    fun shareImageCard(filename: String, base64Png: String, title: String, text: String) {
      // 防止過大 Base64 payload 造成記憶體壓力
      if (base64Png.isBlank() || base64Png.length > 15_000_000) {
        dispatchJsCallback(
          "__onAndroidCardShared",
          JSONObject()
            .put("status", "error")
            .put("message", "圖卡資料大小超出上限")
        )
        return
      }
      val cleaned = sanitizeFileName(filename, "50plus-strength.png")
      val safeName = if (cleaned.endsWith(".png", ignoreCase = true)) cleaned else "$cleaned.png"

      thread(start = true) {
        try {
          val pngBytes = Base64.decode(base64Png, Base64.DEFAULT)
          val dir = File(cacheDir, "shared_cards").apply { mkdirs() }
          val outFile = File(dir, safeName)
          outFile.writeBytes(pngBytes)
          cleanupOldFiles(dir, 10)

          val savedToGallery = savePngToGalleryIfSupported(safeName, pngBytes)
          val contentUri = FileProvider.getUriForFile(
            this@MainActivity,
            "${applicationContext.packageName}.fileprovider",
            outFile
          )

          runOnUiThread {
            try {
              val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "image/png"
                putExtra(Intent.EXTRA_STREAM, contentUri)
                if (title.isNotBlank()) putExtra(Intent.EXTRA_SUBJECT, title)
                if (text.isNotBlank()) putExtra(Intent.EXTRA_TEXT, text)
                clipData = ClipData.newUri(contentResolver, safeName, contentUri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
              }
              val chooser = Intent.createChooser(
                shareIntent,
                title.ifBlank { "分享打卡圖卡" }
              ).apply {
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
              }
              startActivity(chooser)
              dispatchJsCallback(
                "__onAndroidCardShared",
                JSONObject()
                  .put("status", "shared")
                  .put("savedToGallery", savedToGallery)
              )
            } catch (ex: Exception) {
              if (savedToGallery) {
                dispatchJsCallback(
                  "__onAndroidCardShared",
                  JSONObject()
                    .put("status", "saved")
                    .put("savedToGallery", true)
                )
              } else {
                dispatchJsCallback(
                  "__onAndroidCardShared",
                  JSONObject()
                    .put("status", "error")
                    .put("message", ex.message ?: "分享圖卡失敗")
                )
              }
            }
          }
        } catch (ex: Exception) {
          dispatchJsCallback(
            "__onAndroidCardShared",
            JSONObject()
              .put("status", "error")
              .put("message", ex.message ?: "產生圖卡失敗")
          )
        }
      }
    }
  }

  override fun onDestroy() {
    try {
      tts?.stop()
      tts?.shutdown()
    } catch (_: Exception) {
    }
    try {
      mediaPlayer?.release()
    } catch (_: Exception) {
    }
    mediaPlayer = null
    super.onDestroy()
  }
}
