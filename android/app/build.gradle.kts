import java.util.Properties

plugins { id("com.android.application") }

// The deployed site, without https://, e.g. ./gradlew assembleRelease -PsiteHost=example.vercel.app
val siteHost = providers.gradleProperty("siteHost").orNull
    ?: error("Set the site: -PsiteHost=your-site.vercel.app")

// Only for testing against a local server: -PsiteScheme=http -PsiteHost=localhost:3000
val siteScheme = providers.gradleProperty("siteScheme").orNull ?: "https"

// Kept outside the repository. Updates must be signed with the same key.
val signingFile = file(
    providers.environmentVariable("VISION_BOARD_SIGNING").orNull
        ?: "${System.getProperty("user.home")}/.vision-board-signing/signing.properties",
)
val signing = Properties().apply { if (signingFile.exists()) signingFile.inputStream().use(::load) }

android {
    namespace = "app.visionboard.mobile"
    compileSdk = 36

    defaultConfig {
        applicationId = "app.visionboard.mobile"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
        manifestPlaceholders["siteHost"] = siteHost
        manifestPlaceholders["siteDomain"] = siteHost.substringBefore(":")
        manifestPlaceholders["siteScheme"] = siteScheme
        resValue("string", "asset_statements", """[{\"relation\":[\"delegate_permission/common.handle_all_urls\"],\"target\":{\"namespace\":\"web\",\"site\":\"$siteScheme://$siteHost\"}}]""")
    }
    buildFeatures { resValues = true }

    signingConfigs {
        create("release") {
            if (signingFile.exists()) {
                storeFile = file(signing.getProperty("storeFile"))
                storePassword = signing.getProperty("storePassword")
                keyAlias = signing.getProperty("keyAlias")
                keyPassword = signing.getProperty("storePassword")
            }
        }
    }
    buildTypes {
        release { signingConfig = signingConfigs.getByName("release") }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies { implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.8.0") }
