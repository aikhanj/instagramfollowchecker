function normalizeUsername(value) {
  return String(value || "").trim().replace(/^@+/, "").toLowerCase();
}

function parseFollowingJson(json) {
  const list = json?.relationships_following;
  if (!Array.isArray(list)) {
    throw new Error("Invalid following JSON: expected relationships_following array.");
  }

  const usernames = new Set();
  for (const item of list) {
    const username = normalizeUsername(item?.title);
    if (username) usernames.add(username);
  }
  return usernames;
}

function parseFollowersJson(json) {
  if (!Array.isArray(json)) {
    throw new Error("Invalid followers JSON: expected top-level array.");
  }

  const usernames = new Set();
  for (const item of json) {
    const stringListData = item?.string_list_data;
    if (!Array.isArray(stringListData)) continue;

    for (const entry of stringListData) {
      const username = normalizeUsername(entry?.value);
      if (username) usernames.add(username);
    }
  }
  return usernames;
}

async function readJsonFile(file) {
  const text = await file.text();
  return JSON.parse(text);
}

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const followingInput = document.getElementById("followingFile");
const followersInput = document.getElementById("followersFile");
const compareBtn = document.getElementById("compareBtn");
const resultBox = document.getElementById("result");
const errorBox = document.getElementById("error");

function setError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
  resultBox.classList.add("hidden");
}

function setResult(message) {
  resultBox.textContent = message;
  resultBox.classList.remove("hidden");
  errorBox.classList.add("hidden");
}

compareBtn.addEventListener("click", async () => {
  const followingFile = followingInput.files?.[0];
  const followersFile = followersInput.files?.[0];

  if (!followingFile || !followersFile) {
    setError("Please upload both JSON files first.");
    return;
  }

  compareBtn.disabled = true;
  compareBtn.textContent = "Processing...";

  try {
    const [followingJson, followersJson] = await Promise.all([
      readJsonFile(followingFile),
      readJsonFile(followersFile),
    ]);

    const following = parseFollowingJson(followingJson);
    const followers = parseFollowersJson(followersJson);

    const notFollowingBack = [...following].filter((u) => !followers.has(u)).sort();
    const output = notFollowingBack.join("\n") + (notFollowingBack.length ? "\n" : "");

    downloadTextFile("not_following_back.txt", output);
    setResult(
      `Done. Following: ${following.size}, Followers: ${followers.size}, Doesn't follow back: ${notFollowingBack.length}.`
    );
  } catch (error) {
    setError(`Could not process files: ${error.message}`);
  } finally {
    compareBtn.disabled = false;
    compareBtn.textContent = "Compare and Download TXT";
  }
});
