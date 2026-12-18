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
import android.speech.tts.TextToSpeech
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
  private var pendingSpeech: PendingSpeech? = null
  private var lastLangTag: String = "zh-TW"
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

    initTts()
  }

  private fun initTts() {
    tts = TextToSpeech(this) { status ->
      if (status == TextToSpeech.SUCCESS) {
        val engine = tts ?: return@TextToSpeech
        val speechAttrs = AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
          .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
          .build()
        engine.setAudioAttributes(speechAttrs)

        val candidates = listOf(
          Locale.TAIWAN,
          Locale.TRADITIONAL_CHINESE,
          Locale.CHINESE
        )
        for (loc in candidates) {
          val res = engine.setLanguage(loc)
          if (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED) {
            break
          }
        }
        ttsReady = true
        pendingSpeech?.let { item ->
          pendingSpeech = null
          speakInternal(item.text, item.rate, item.interrupt, item.langTag)
        }
      }
    }
  }

  private fun applyTtsLocale(engine: TextToSpeech, langTag: String) {
    val candidates = when {
      langTag.startsWith("en", ignoreCase = true) -> listOf(Locale.US, Locale.ENGLISH)
      langTag.startsWith("ja", ignoreCase = true) -> listOf(Locale.JAPAN, Locale.JAPANESE)
      langTag.equals("zh-CN", ignoreCase = true) -> listOf(Locale.SIMPLIFIED_CHINESE, Locale.CHINA, Locale.CHINESE)
      else -> listOf(Locale.TAIWAN, Locale.TRADITIONAL_CHINESE, Locale.CHINESE)
    }
    for (loc in candidates) {
      val res = engine.setLanguage(loc)
      if (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED) {
        return
      }
    }
  }

  private fun speakInternal(
    text: String,
    rate: Float,
    interrupt: Boolean,
    langTag: String = "zh-TW"
  ) {
    val engine = tts ?: return
    if (!ttsReady) {
      pendingSpeech = PendingSpeech(text, rate, interrupt, langTag)
      return
    }
    try {
      if (langTag != lastLangTag) {
        applyTtsLocale(engine, langTag)
        lastLangTag = langTag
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
        try {
          tts?.stop()
        } catch (_: Exception) {
        }
      }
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
            if (result?.resultCode == Activity.RESULT_OK) {
              val uri = result.data?.data
              if (uri != null) {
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
                val escaped = JSONObject.quote(payload.toString())
                activeWebView?.evaluateJavascript(
                  "window.__onAndroidMusicPicked && window.__onAndroidMusicPicked(JSON.parse($escaped));",
                  null
                )
              }
            }
          }
        } catch (_: Exception) {
        }
      }
    }

    @JavascriptInterface
    fun playLocalMusic(uriStr: String, volume: Float) {
      runOnUiThread {
        try {
          mediaPlayer?.release()
          mediaPlayer = null
          val safeVol = volume.coerceIn(0.05f, 1.0f)
          val mp = MediaPlayer().apply {
            setAudioAttributes(
              AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build()
            )
            setDataSource(this@MainActivity, Uri.parse(uriStr))
            isLooping = true
            setVolume(safeVol, safeVol)
            setOnPreparedListener { it.start() }
            prepareAsync()
          }
          mediaPlayer = mp
        } catch (_: Exception) {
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
          try {
            val yt = Intent(Intent.ACTION_VIEW, Uri.parse("https://music.youtube.com"))
            yt.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            startActivity(yt)
          } catch (_: Exception) {
          }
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
              val dir = File(cacheDir, "exports").apply { mkdirs() }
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
