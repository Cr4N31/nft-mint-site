/* ===========================
   NANA Frontend – Single JS
   =========================== */

/* ---------- Helpers ---------- */
const $ = (sel, scope = document) => scope.querySelector(sel);
const $$ = (sel, scope = document) => Array.from(scope.querySelectorAll(sel));

function formatDateDDMMYYYY(d) {
  const day = String(d.getDate());
  const month = String(d.getMonth() + 1);
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

function parseDDMMYYYY(str) {
  // expects "dd/mm/yyyy"
  const [d, m, y] = str.split("/").map(n => parseInt(n, 10));
  return new Date(y, m - 1, d);
}

function toast(message) {
  const el = document.createElement("div");
  el.className =
    "fixed top-5 right-5 z-50 px-4 py-3 rounded-lg shadow-lg text-white bg-green-600";
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}

function showModal(html) {
  const wrap = document.createElement("div");
  wrap.className =
    "fixed inset-0 z-50 flex items-center justify-center bg-black/60";
  wrap.innerHTML = html;
  document.body.appendChild(wrap);
  return wrap;
}

function truncateAddress(addr) {
  if (!addr || addr.length < 10) return addr || "";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

/* ---------- Wallet (mock + MetaMask if available) ---------- */
async function connectWallet() {
  try {
    let address = null;

    // Try MetaMask / EVM providers if present
    if (window.ethereum && typeof window.ethereum.request === "function") {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      address = accounts && accounts[0] ? accounts[0] : null;
    }

    // Fallback mock address
    if (!address) {
      address = "0x1234...ABCD";
    }

    localStorage.setItem("walletConnected", "true");
    localStorage.setItem("walletAddress", address);

    // Update UI if elements exist
    const walletText = $("#walletText");
    if (walletText) walletText.textContent = truncateAddress(address);

    const connectBtn = $("#connectWalletBtn");
    if (connectBtn) {
      connectBtn.classList.remove("bg-gradient-primary");
      connectBtn.classList.add("bg-green-500", "text-white");
      connectBtn.textContent = "Wallet Connected";
    }

    toast(`Wallet connected: ${truncateAddress(address)}`);
    return address;
  } catch (err) {
    console.error(err);
    toast("Failed to connect wallet");
    return null;
  }
}

function isWalletConnected() {
  return localStorage.getItem("walletConnected") === "true";
}

/* ---------- Page Guards (NFTs) ---------- */
function guardNFTsPage() {
  const nftList = $("#nftList") || $(".nft-list");
  if (!nftList) return; // not on NFTs page

  if (!isWalletConnected()) {
    // Hide content & show gate
    if (nftList) nftList.classList.add("hidden");

    const gate = showModal(`
      <div class="bg-white rounded-2xl shadow-xl p-6 max-w-md w-[90%] text-center">
        <h2 class="text-2xl font-bold mb-2">Wallet Required</h2>
        <p class="text-gray-700 mb-4">Please connect your wallet to view your NFTs.</p>
        <button id="gateConnectBtn"
          class="px-4 py-2 rounded-lg bg-yellow-500 text-black font-semibold hover:bg-yellow-600">
          Connect Wallet
        </button>
      </div>
    `);

    $("#gateConnectBtn", gate).addEventListener("click", async () => {
      const addr = await connectWallet();
      if (addr) {
        gate.remove();
        if (nftList) nftList.classList.remove("hidden");
        // after connect, populate if data exists
        populateNFTsFromStorage();
        // also show first-mint gift if needed
        maybeShowGiftPopup();
      }
    });
  } else {
    // already connected → populate
    populateNFTsFromStorage();
    maybeShowGiftPopup();
  }
}

/* ---------- Lock Period Handling (Mint page) ---------- */
function setupLockButtons() {
  const buttons = $$(".lock-btn");
  const unlockDateEl = $("#unlockDate");
  if (!buttons.length || !unlockDateEl) return;

  let selectedCode = null;
  let selectedLabel = null;

  // calculate unlock date from code
  const calcUnlockDateFromCode = (code) => {
    const now = new Date();
    switch (code) {
      case "6m":
        now.setMonth(now.getMonth() + 6);
        break;
      case "1y":
        now.setFullYear(now.getFullYear() + 1);
        break;
      case "2y":
        now.setFullYear(now.getFullYear() + 2);
        break;
      case "4y":
        now.setFullYear(now.getFullYear() + 4);
        break;
      case "6y":
        now.setFullYear(now.getFullYear() + 6);
        break;
      case "10y":
        now.setFullYear(now.getFullYear() + 10);
        break;
      default:
        break;
    }
    return formatDateDDMMYYYY(now);
  };

  // store on element for later access
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      // visual active state
      buttons.forEach((b) => {
        b.classList.remove("bg-yellow-500", "text-black", "font-semibold");
        b.classList.add("bg-gray-900", "text-white");
      });
      btn.classList.add("bg-yellow-500", "text-black", "font-semibold");
      btn.classList.remove("bg-gray-900", "text-white");

      selectedCode = btn.dataset.period || "";
      selectedLabel =
        btn.dataset.label || btn.textContent.trim() || selectedCode;

      const unlockDate = calcUnlockDateFromCode(selectedCode);
      unlockDateEl.textContent = `Unlocks on ${unlockDate}`;
      // stash selection on document for mint handler
      document.__NANA_LOCK__ = {
        code: selectedCode,
        label: selectedLabel,
        unlockDate,
      };
      updateMintButtonState();
    });
  });
}

/* ---------- Image Preview (Mint page) ---------- */
function setupImagePreview() {
  const imageInput = $("#imageUpload");
  if (!imageInput) return;

  imageInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      let preview = $("#imagePreview");
      if (!preview) {
        preview = document.createElement("img");
        preview.id = "imagePreview";
        preview.className = "mt-4 rounded-lg shadow-md max-h-60 mx-auto";
        imageInput.parentElement.appendChild(preview);
      }
      preview.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ---------- Mint Enable/Disable ---------- */
function updateMintButtonState() {
  const mintButton = $("#mintButton");
  const amountInput = $("#croAmount");
  const imageInput = $("#imageUpload");
  if (!mintButton || !amountInput || !imageInput) return;

  const hasLock = !!document.__NANA_LOCK__;
  const hasAmount = amountInput.value && parseFloat(amountInput.value) > 0;
  const hasImage = imageInput.files && imageInput.files.length > 0;

  if (hasLock && hasAmount && hasImage) {
    mintButton.disabled = false;
    mintButton.classList.remove("opacity-50", "cursor-not-allowed");
  } else {
    mintButton.disabled = true;
    mintButton.classList.add("opacity-50", "cursor-not-allowed");
  }
}

/* ---------- Mint Button Logic (Mint page) ---------- */
function setupMintHandler() {
  const mintButton = $("#mintButton");
  const amountInput = $("#croAmount");
  const imageInput = $("#imageUpload");
  if (!mintButton || !amountInput || !imageInput) return;

  // inputs affect mint state
  amountInput.addEventListener("input", updateMintButtonState);
  imageInput.addEventListener("change", updateMintButtonState);

  mintButton.addEventListener("click", (e) => {
    e.preventDefault();

    if (!isWalletConnected()) {
      toast("Please connect your wallet first.");
      return;
    }

    const lock = document.__NANA_LOCK__;
    if (!lock) {
      toast("Please select a lock period.");
      return;
    }
    if (!amountInput.value || parseFloat(amountInput.value) <= 0) {
      toast("Please enter a valid NANA(CRO) amount.");
      return;
    }
    if (!imageInput.files || !imageInput.files[0]) {
      toast("Please choose an image to mint.");
      return;
    }

    const file = imageInput.files[0];
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64Image = ev.target.result;

      const nftData = {
        image: base64Image,
        lockPeriod: lock.label,          // e.g., "6 Months" or "1 Year"
        lockCode: lock.code,             // e.g., "6m", "1y"
        amount: amountInput.value,       // numeric string
        unlockDate: lock.unlockDate,     // dd/mm/yyyy
        mintedAt: formatDateDDMMYYYY(new Date()),
      };

      localStorage.setItem("mintedNFT", JSON.stringify(nftData));

      // First-mint gift flag
      const hasMintedBefore = localStorage.getItem("hasMintedBefore") === "true";
      if (!hasMintedBefore) {
        localStorage.setItem("showGiftPopup", "true");
        localStorage.setItem("hasMintedBefore", "true");
      }

      // Success toast then navigate
      toast("NFT is successfully minted and locked");
      setTimeout(() => {
        window.location.href = "./nfts.html";
      }, 900);
    };
    reader.readAsDataURL(file);
  });
}

/* ---------- NFTs Page Population ---------- */
function populateNFTsFromStorage() {
  const nftList = $("#nftList") || $(".nft-list");
  if (!nftList) return;

  const dataRaw = localStorage.getItem("mintedNFT");
  if (!dataRaw) {
    nftList.innerHTML = `
      <div class="text-center text-gray-300 p-6 bg-[#352315] rounded-lg">
        No NFTs minted yet.
      </div>`;
    return;
  }

  const data = JSON.parse(dataRaw);

  // Is unlocked?
  const now = new Date();
  const unlock = parseDDMMYYYY(data.unlockDate);
  const isUnlocked = now >= unlock;

  nftList.innerHTML = `
    <div class="nft-item">
      <div class="nft-image-container" data-aos="fade-up">
        <img src="${data.image}" alt="NFT Image" class="nft-image rounded-lg w-full object-cover">
      </div>
      <div class="nft-details bg-[#352315] backdrop-blur-md rounded-lg shadow-lg p-4 mt-3">
        <h2 class="nft-title text-white font-bold mb-2">Minted NFT</h2>
        <p class="text-white flex justify-between">Lock Period: <span>${data.lockPeriod}</span></p>
        <p class="text-white flex justify-between">Locked Amount: <span>${data.amount} NANA</span></p>
        <p class="text-white flex justify-between">Unlock Date: <span>${data.unlockDate}</span></p>
        <button ${isUnlocked ? "" : "disabled"}
          class="claim-button mt-3 inline-flex items-center justify-center gap-2
                 rounded-lg px-6 py-3 font-semibold
                 ${isUnlocked
                   ? "bg-gradient-to-r from-yellow-400 to-yellow-500 text-black hover:from-yellow-500 hover:to-yellow-600"
                   : "opacity-50 cursor-not-allowed bg-gradient-to-r from-yellow-400 to-yellow-500 text-black"}">
          <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor"
               viewBox="0 0 24 24" class="w-6 h-6 mr-2">
            <path d="M20 7h-2.17A3.001 3.001 0 0 0 12 4.1 3.001 3.001 0 0 0 6.17 7H4c-1.1 0-2 .9-2 2v2c0 
              .55.45 1 1 1h1v8c0 1.1.9 2 2 2h12c1.1 0 2-.9 
              2-2v-8h1c.55 0 1-.45 1-1V9c0-1.1-.9-2-2-2ZM12 
              6c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 
              1-1Zm-6 3c0-.55.45-1 1-1h2v2H6V9Zm6 11H8v-6h4v6Zm6 
              0h-4v-6h4v6Zm1-8H5V9h3v2c0 .55.45 1 1 
              1h6c.55 0 1-.45 1-1V9h3v3Z"/>
          </svg>
          ${isUnlocked ? `Claim ${data.amount} NANA` : `Available on ${data.unlockDate}`}
        </button>
      </div>
    </div>
  `;

  // Claim button handler (mock)
  const claimBtn = $(".claim-button", nftList);
  if (claimBtn && isUnlocked) {
    claimBtn.addEventListener("click", () => {
      toast("Rewards claimed! (mock)");
      // TODO: backend integration
    });
  }
}

/* ---------- First-mint Gift Popup on NFTs Page ---------- */
function maybeShowGiftPopup() {
  const shouldShow = localStorage.getItem("showGiftPopup") === "true";
  const nftList = $("#nftList") || $(".nft-list");
  if (!nftList || !shouldShow) return;

  const modal = showModal(`
    <div class="bg-yellow-100 border-2 border-yellow-500 p-6 rounded-2xl shadow-xl text-center max-w-sm w-[90%]">
      <h3 class="text-xl font-bold text-yellow-800">🎉 Congratulations!</h3>
      <p class="mt-2 text-yellow-800">You’ve minted your first NFT. Claim your gift box now!</p>
      <div class="mt-4">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"
             class="w-20 h-20 mx-auto animate-bounce fill-current text-yellow-600">
          <path d="M8 24h48v32a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V24zm48-6H8a2 2 0 0 1 0-4h17.2a6 6 0 1 1 5.8-7.5A6 6 0 1 1 36.8 14H56a2 2 0 0 1 0 4zM28 10a2 2 0 1 0-2-2 2 2 0 0 0 2 2zm12 0a2 2 0 1 0-2-2 2 2 0 0 0 2 2z"/>
        </svg>
      </div>
      <button id="claimGiftBtn"
        class="mt-5 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700">
        Claim Gift
      </button>
    </div>
  `);

  $("#claimGiftBtn", modal).addEventListener("click", () => {
    toast("🎁 Gift Box Claimed!");
    localStorage.removeItem("showGiftPopup");
    modal.remove();
  });
}

/* ---------- AOS (if included) ---------- */
(function initAOS() {
  if (window.AOS && typeof AOS.init === "function") {
    AOS.init({ duration: 1000, once: false, offset: 120 });
  }
})();

/* ---------- Connect Wallet Button (any page) ---------- */
(function bindConnectWalletButton() {
  const btn = $("#connectWalletBtn");
  if (!btn) return;
  btn.addEventListener("click", connectWallet);

  // reflect existing connection on load
  const addr = localStorage.getItem("walletAddress");
  if (isWalletConnected() && addr) {
    const walletText = $("#walletText");
    if (walletText) walletText.textContent = truncateAddress(addr);
    btn.classList.remove("bg-gradient-primary");
    btn.classList.add("bg-green-500", "text-white");
    btn.textContent = "Wallet Connected";
  }
})();

/* ---------- Init per page ---------- */
document.addEventListener("DOMContentLoaded", () => {
  // Mint page hooks (exists only on mint page)
  setupLockButtons();
  setupImagePreview();
  setupMintHandler();
  updateMintButtonState(); // initial state

  // NFTs page guard + population
  guardNFTsPage();
});
