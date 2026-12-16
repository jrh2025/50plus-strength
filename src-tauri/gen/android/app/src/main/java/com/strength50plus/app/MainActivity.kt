package com.strength50plus.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.media.MediaPlayer
import android.net.Uri
import android.os.Bundle
import android.provider.OpenableColumns
import android.speech.tts.TextToSpeech
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import org.json.JSONObject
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
