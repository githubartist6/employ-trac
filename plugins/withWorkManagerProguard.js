const { withDangerousMod } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

const RULES = `
# Keep AndroidX WorkManager & Room WorkDatabase in R8/ProGuard release builds
-keep class androidx.work.** { *; }
-keep class androidx.room.** { *; }
-keep class * extends androidx.room.RoomDatabase { *; }
-dontwarn androidx.work.**
-dontwarn androidx.room.**
`.trim();

module.exports = function withWorkManagerProguard(config) {
  return withDangerousMod(config, [
    "android",
    async (cfg) => {
      const proguardPath = path.join(
        cfg.modRequest.platformProjectRoot,
        "app",
        "proguard-rules.pro"
      );
      fs.mkdirSync(path.dirname(proguardPath), { recursive: true });
      const existing = fs.existsSync(proguardPath)
        ? fs.readFileSync(proguardPath, "utf8")
        : "";
      if (!existing.includes("androidx.work.impl.WorkDatabase") && !existing.includes("androidx.work.**")) {
        fs.writeFileSync(proguardPath, `${existing}\n\n${RULES}\n`, "utf8");
      }
      return cfg;
    },
  ]);
};