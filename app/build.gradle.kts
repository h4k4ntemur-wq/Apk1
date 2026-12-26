plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.hakan.ogretmenevrak"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.hakan.ogretmenevrak"
        minSdk = 24
        targetSdk = 35
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1.0." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    signingConfigs {
        // Sabit anahtar: her yeni APK eskisinin üzerine kurulabilsin, veriler silinmesin.
        create("sabit") {
            storeFile = file("ogretmenevrak.keystore")
            storePassword = "ogretmenevrak"
            keyAlias = "ogretmenevrak"
            keyPassword = "ogretmenevrak"
        }
    }

    buildTypes {
        getByName("release") {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("sabit")
        }
        getByName("debug") {
            signingConfig = signingConfigs.getByName("sabit")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.webkit:webkit:1.12.1")
    // Fotoğraftan sınıf listesi: yazı tanıma telefonda, internetsiz (Latin alfabesi, Türkçe harfler dahil)
    // Yazı tanıma modeli APK içinde değil, Google Play Hizmetleri üzerinden gelir (APK ~40 MB küçülür)
    implementation("com.google.android.gms:play-services-mlkit-text-recognition:19.0.1")
}
