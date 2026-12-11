import { readFileSync } from "node:fs";

const configPath = "android/app/google-services.json";
const expectedPackage = "vn.q89.laikep";
const expectedProject = "q-bot-fx-c1d1e";
const expectedAppId = "1:564346108704:android:3311765d27a7423cbd7545";
const expectedSha1 = (process.env.ANDROID_SIGNING_SHA1 ?? "").replaceAll(":", "").toLowerCase();

if (!expectedSha1) {
  throw new Error("ANDROID_SIGNING_SHA1 is required to validate Google Sign-In.");
}

const config = JSON.parse(readFileSync(configPath, "utf8"));
if (config.project_info?.project_id !== expectedProject) {
  throw new Error("google-services.json belongs to the wrong Firebase project.");
}

const app = (config.client ?? []).find(
  (entry) => entry.client_info?.android_client_info?.package_name === expectedPackage,
);
if (!app) {
  throw new Error(`google-services.json has no Android app for ${expectedPackage}.`);
}
if (app.client_info?.mobilesdk_app_id !== expectedAppId) {
  throw new Error("google-services.json does not match the registered Firebase Android app ID.");
}

const oauthClients = app.oauth_client ?? [];
const androidClient = oauthClients.some((client) => {
  if (client.client_type !== 1) return false;
  const info = client.android_info ?? {};
  const certificate = String(info.certificate_hash ?? "").replaceAll(":", "").toLowerCase();
  return info.package_name === expectedPackage && certificate === expectedSha1;
});
const webClient = oauthClients.some((client) => client.client_type === 3 && client.client_id);

if (!androidClient) {
  throw new Error(
    "No Android OAuth client matches package vn.q89.laikep and this APK signing SHA-1. Add this SHA-1 in Firebase Project settings, then download google-services.json again.",
  );
}
if (!webClient) {
  throw new Error(
    "No Web OAuth client (client_type 3) exists in google-services.json. Check Firebase Authentication Google provider and OAuth configuration.",
  );
}

console.log("Firebase Android configuration verified:");
console.log(`- Project: ${config.project_info.project_id}`);
console.log(`- Package: ${expectedPackage}`);
console.log("- Firebase Android App ID matches the registered app.");
console.log("- Android OAuth client matches the actual APK signing SHA-1.");
console.log("- Web OAuth client is present.");
