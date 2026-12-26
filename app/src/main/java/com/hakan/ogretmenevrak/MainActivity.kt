package com.hakan.ogretmenevrak

import android.Manifest
import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.core.content.FileProvider
import androidx.webkit.WebViewAssetLoader
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

class MainActivity : Activity() {

    private lateinit var webView: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var fotoUri: Uri? = null

    companion object {
        private const val FILE_REQUEST = 41
        private const val FOTO_REQUEST = 42
        private const val START_URL = "https://appassets.androidplatform.net/assets/www/index.html"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        setContentView(webView)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.allowFileAccess = false
        webView.settings.textZoom = 100

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                if (url.host == "appassets.androidplatform.net") return false
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, url))
                } catch (e: Exception) {
                    toast("Bağlantı açılamadı")
                }
                return true
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView,
                callback: ValueCallback<Array<Uri>>,
                params: FileChooserParams
            ): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                return try {
                    startActivityForResult(params.createIntent(), FILE_REQUEST)
                    true
                } catch (e: Exception) {
                    fileCallback = null
                    toast("Dosya seçici açılamadı")
                    false
                }
            }
        }

        webView.addJavascriptInterface(Bridge(), "Android")

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(START_URL)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == FOTO_REQUEST) {
            val uri = if (resultCode == RESULT_OK) (data?.data ?: fotoUri) else null
            if (uri == null) jsCagir("onFotoHata", "Fotoğraf seçilmedi") else fotoOkuUri(uri)
            return
        }
        if (requestCode == FILE_REQUEST) {
            fileCallback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
            fileCallback = null
            return
        }
        @Suppress("DEPRECATION")
        super.onActivityResult(requestCode, resultCode, data)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        webView.evaluateJavascript("(window.onAndroidBack && window.onAndroidBack()) ? '1' : '0'") { result ->
            if (result == null || !result.contains("1")) {
                finish()
            }
        }
    }

    private fun jsCagir(fn: String, arg: String) {
        val q = JSONObject.quote(arg)
        runOnUiThread { webView.evaluateJavascript("window.$fn && window.$fn($q)", null) }
    }

    // Fotoğraftaki yazıları satır satır, konumlarıyla birlikte web tarafına verir; satırlar orada tabloya dizilir
    private fun fotoOkuUri(uri: Uri) {
        try {
            // PDF ise ilk sayfa yüksek çözünürlükte resme çevrilip okunur (ör. e-Okul ders programı çıktısı)
            val image = if ((contentResolver.getType(uri) ?: "").contains("pdf")) {
                val pfd = contentResolver.openFileDescriptor(uri, "r") ?: throw IllegalStateException("PDF açılamadı")
                val renderer = PdfRenderer(pfd)
                val page = renderer.openPage(0)
                val olcek = (2400f / maxOf(page.width, page.height)).coerceIn(1f, 4f)
                val bmp = Bitmap.createBitmap((page.width * olcek).toInt(), (page.height * olcek).toInt(), Bitmap.Config.ARGB_8888)
                bmp.eraseColor(Color.WHITE)
                page.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                page.close(); renderer.close(); pfd.close()
                InputImage.fromBitmap(bmp, 0)
            } else InputImage.fromFilePath(this, uri)
            TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS).process(image)
                .addOnSuccessListener { text ->
                    val arr = JSONArray()
                    for (block in text.textBlocks) for (line in block.lines) {
                        val b = line.boundingBox ?: continue
                        arr.put(JSONObject().put("t", line.text).put("x", b.left).put("y", b.centerY()).put("h", b.height()))
                    }
                    jsCagir("onFotoOkundu", arr.toString())
                }
                .addOnFailureListener { e -> jsCagir("onFotoHata", "Yazılar okunamadı. Yazı tanıma ilk kullanımda internetten iner; internete bağlıyken birkaç dakika sonra yeniden dene. (${e.message})") }
        } catch (e: Exception) {
            jsCagir("onFotoHata", "Fotoğraf açılamadı: ${e.message}")
        }
    }

    private fun toast(msg: String) {
        runOnUiThread { Toast.makeText(this, msg, Toast.LENGTH_LONG).show() }
    }

    private fun writeCacheFile(name: String, base64: String): File {
        val dir = File(cacheDir, "evrak")
        dir.mkdirs()
        val file = File(dir, safeName(name))
        file.writeBytes(Base64.decode(base64, Base64.DEFAULT))
        return file
    }

    private fun safeName(name: String): String =
        name.replace(Regex("[\\\\/:*?\"<>|]"), "_").take(120)

    inner class Bridge {

        @JavascriptInterface
        fun isAndroid(): Boolean = true

        // Kamera, galeri ya da PDF seçtirir, sonra yazıları okur (onFotoOkundu / onFotoHata)
        @JavascriptInterface
        fun fotoOku() {
            runOnUiThread {
                try {
                    val dir = File(cacheDir, "foto"); dir.mkdirs()
                    val file = File(dir, "liste.jpg")
                    val uri = FileProvider.getUriForFile(this@MainActivity, "$packageName.files", file)
                    fotoUri = uri
                    val kamera = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                        putExtra(MediaStore.EXTRA_OUTPUT, uri)
                        addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    val galeri = Intent(Intent.ACTION_GET_CONTENT).apply {
                        type = "*/*"; addCategory(Intent.CATEGORY_OPENABLE)
                        putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("image/*", "application/pdf"))
                    }
                    val secici = Intent.createChooser(galeri, "Fotoğraf ya da PDF seç").apply {
                        if (kamera.resolveActivity(packageManager) != null) putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(kamera))
                    }
                    startActivityForResult(secici, FOTO_REQUEST)
                } catch (e: Exception) {
                    jsCagir("onFotoHata", "Kamera ya da galeri açılamadı")
                }
            }
        }

        @JavascriptInterface
        fun shareFile(name: String, base64: String, mime: String) {
            try {
                val file = writeCacheFile(name, base64)
                val uri = FileProvider.getUriForFile(this@MainActivity, "$packageName.files", file)
                val intent = Intent(Intent.ACTION_SEND).apply {
                    type = mime
                    putExtra(Intent.EXTRA_STREAM, uri)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                runOnUiThread { startActivity(Intent.createChooser(intent, "Paylaş")) }
            } catch (e: Exception) {
                toast("Paylaşılamadı: ${e.message}")
            }
        }

        @JavascriptInterface
        fun openFile(name: String, base64: String, mime: String) {
            try {
                val file = writeCacheFile(name, base64)
                val uri = FileProvider.getUriForFile(this@MainActivity, "$packageName.files", file)
                val intent = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(uri, mime)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                runOnUiThread {
                    try {
                        startActivity(intent)
                    } catch (e: Exception) {
                        toast("Bu dosyayı açacak uygulama yok (ör. Word, WPS, Google Dokümanlar)")
                    }
                }
            } catch (e: Exception) {
                toast("Açılamadı: ${e.message}")
            }
        }

        @JavascriptInterface
        fun saveFile(name: String, base64: String, mime: String) {
            if (Build.VERSION.SDK_INT < 29) {
                shareFile(name, base64, mime)
                return
            }
            try {
                val values = ContentValues().apply {
                    put(MediaStore.MediaColumns.DISPLAY_NAME, safeName(name))
                    put(MediaStore.MediaColumns.MIME_TYPE, mime)
                    put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Ogretmen Evrak")
                }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    ?: throw IllegalStateException("Kayıt yeri bulunamadı")
                contentResolver.openOutputStream(uri)?.use { it.write(Base64.decode(base64, Base64.DEFAULT)) }
                toast("İndirilenler/Ogretmen Evrak klasörüne kaydedildi")
            } catch (e: Exception) {
                toast("Kaydedilemedi: ${e.message}")
            }
        }

        @JavascriptInterface
        fun printPdf(jobName: String) {
            runOnUiThread {
                val pm = getSystemService(PRINT_SERVICE) as PrintManager
                val adapter = webView.createPrintDocumentAdapter(jobName)
                val attrs = PrintAttributes.Builder()
                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                    .build()
                pm.print(jobName, adapter, attrs)
            }
        }

        // Yatay belgeler (yıllık plan gibi) yazdırma ekranında yatay A4 ile açılır
        @JavascriptInterface
        fun printPdfYon(jobName: String, yatay: Boolean) {
            runOnUiThread {
                val pm = getSystemService(PRINT_SERVICE) as PrintManager
                val adapter = webView.createPrintDocumentAdapter(jobName)
                val boyut = if (yatay) PrintAttributes.MediaSize.ISO_A4.asLandscape() else PrintAttributes.MediaSize.ISO_A4.asPortrait()
                val attrs = PrintAttributes.Builder()
                    .setMediaSize(boyut)
                    .build()
                pm.print(jobName, adapter, attrs)
            }
        }

        @JavascriptInterface
        fun setReminders(json: String) {
            Reminders.save(this@MainActivity, json)
            Reminders.scheduleAll(this@MainActivity)
        }

        @JavascriptInterface
        fun requestNotifications() {
            if (Build.VERSION.SDK_INT >= 33 &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) {
                runOnUiThread { requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 7) }
            }
        }

        @JavascriptInterface
        fun setDarkBars(dark: Boolean) {
            runOnUiThread {
                val w = window
                w.statusBarColor = if (dark) 0xFF15121F.toInt() else 0xFF4A30C4.toInt()
                w.navigationBarColor = if (dark) 0xFF15121F.toInt() else 0xFFFAF7F2.toInt()
                if (Build.VERSION.SDK_INT >= 26) {
                    @Suppress("DEPRECATION")
                    w.decorView.systemUiVisibility =
                        if (dark) 0 else android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
                }
            }
        }

        @JavascriptInterface
        fun toast(msg: String) {
            this@MainActivity.toast(msg)
        }
    }
}
