# NFT Minting Frontend

This is the frontend part of an NFT minting project. It was built to provide the user-facing interface for minting, locking, and interacting with NFTs. The backend logic and blockchain integrations are handled by a separate team — this repo is purely the frontend.

---

## Features

- Responsive UI built with **Tailwind CSS v4**
- Wallet connect button (stubbed, awaiting backend integration)
- CRO amount input with button validation (button is only enabled when CRO amount is entered)
- NFT card display section (currently placeholder logic)
- Sections styled for minting, locking, and community interaction
- Hover and glow effects for better UX

---

## Known Issues / Limitations

- **NFT card population logic is faulty** → cards are not rendering correctly or dynamically. Needs backend data feed or improved frontend state handling.
- No actual blockchain interaction — mint and lock are not functional until backend is wired in.
- Wallet connect is UI-only right now.
- There is an unsolved bug in the nft population logic and NFT page accessibility

---

## Tech Stack

- **HTML5**
- **Tailwind CSS v4**
- **JavaScript (ES6)**

---

# Project Structure

```
project-root/
│
├── src/
│   ├── index.html       # Main entry point
│   ├── nfts.html        # NFT cards page
│   ├── mint.html        # NFT minting page
│   ├── gallery.html     # NFT gallery page
│   ├── styles.css       # Custom styles
│   └── output.css       # Tailwind v4 build output
│
├── img/                # Logo (SVG) and other images
│
├── package.json         # Project metadata & dependencies
├── package-lock.json    # Dependency lock file
├── node_modules/        # Installed dependencies
└── README.txt           # Documentation
```

//NOTE
//Buttons, inputs, and placeholders are wired with ids and classes so you can hook in logic easily.

//CRO amount validation is already handled in the frontend.

//Replace the NFT card population logic with API-driven rendering.

//Wallet connect button is styled and positioned — just needs Web3 integration.