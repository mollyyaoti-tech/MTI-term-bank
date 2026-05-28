# MTI Terminology Manager

A browser-based tool for Master's students in Translation and Interpreting to collect, organise, review, and export bilingual terminology entries for Chinese–English translation and interpreting tasks.

**Two storage modes:**
- **Local mode** — All data saved in browser `localStorage`. No server needed.
- **Cloud mode** — Sync terminology to a Google Sheet via Google Apps Script. Data persists across browsers and devices.

## How to open on macOS

1. Open **Terminal** (from Applications/Utilities or Spotlight).
2. Navigate to this folder:
   ```
   cd /Users/molly/Desktop/杂/MTI\ terminology\ bank
   ```
3. Start a local server (required for the app to load correctly):
   ```
   python3 -m http.server 8000
   ```
4. Open Safari or Chrome and visit:
   ```
   http://localhost:8000
   ```

Alternatively, open `index.html` directly from Finder (double-click). Note: some browsers may restrict `localStorage` when using the `file://` protocol — the local server method is recommended.

## Features

- **18-field entry form**: source term, target term, language direction, domain, subdomain, part of speech, definition, context sentence, suggested translation, alternatives, collocations, register, source/reference, difficulty, status, notes, date added, last reviewed.
- **Add / Edit / Delete** with confirmation prompts.
- **Search** across source term, target term, domain, subdomain, notes, and context.
- **Filter** by domain, language direction, difficulty level, and status.
- **Sort** by date added, source/target term, domain, or difficulty.
- **Summary cards** showing total terms, new terms, needs-review, mastered, and domain count.
- **Review mode** — flashcard-style: see the source term, tap to reveal the answer, then mark as "I know this" or "Needs review". Status and review date update automatically.
- **Quick domain presets**: Legal, Court, Tribunal, Medical, Public Health, Migration, Customs, Education, Finance, Housing/Tenancy.
- **Export to CSV** (opens in Excel/Numbers).
- **Export/Import JSON backup**.
- **Clear all data** (with double confirmation).
- **Batch add** — paste tab-separated or comma-separated data, map columns to fields, preview, and import multiple entries at once. Supports quoting, custom delimiters, and auto-detects column headers.
- **Cloud sync** — Optional Google Sheets integration via Google Apps Script. Click **Settings** in the toolbar to configure.
- **localStorage fallback** — When offline or not configured, data is cached locally.

## Setting up Cloud Sync (Google Sheets + Apps Script)

### Step 1: Create the Google Sheet

1. Go to **https://sheets.new** (or Google Drive → New → Google Sheets)
2. Rename the bottom sheet tab to `Terms`
3. In row 1, paste this header row (19 columns):

   ```
   id	sourceTerm	targetTerm	languageDirection	domain	subdomain	partOfSpeech	definition	contextSentence	suggestedTranslation	alternativeTranslations	collocations	register	difficulty	status	source	notes	dateAdded	lastReviewedDate
   ```

4. Copy the **Sheet ID** from the URL:
   `https://docs.google.com/spreadsheets/d/THIS_IS_THE_ID/edit#gid=0`

### Step 2: Deploy the Apps Script

1. In your Sheet, go to **Extensions → Apps Script**
2. Delete any default code
3. Open `Code.gs` from this project folder, copy the entire contents, and paste it into the Apps Script editor
4. Replace `YOUR_SHEET_ID_HERE` at the top with the Sheet ID from Step 1
5. Click **Save** (floppy disk icon) — name the project `MTI Terminology API`
6. Click **Deploy → New deployment**
7. Set:
   - **Type**: Web app
   - **Execute as**: Me
   - **Who has access**: Anyone
8. Click **Deploy**, then copy the **Web App URL** (looks like `https://script.google.com/macros/s/.../exec`)

### Step 3: Configure the App

1. Open the MTI Terminology Manager in your browser
2. Click the **Settings** button in the toolbar
3. Paste the Web App URL into the field
4. Click **Test Connection** — you should see a success message
5. Click **Save & Sync** — your terminology data will now sync to the Google Sheet

### How it works

| Operation | Local only | With cloud sync |
|-----------|-----------|-----------------|
| Add entry | Saved to localStorage | Saved locally + sent to sheet |
| Edit entry | Updated in localStorage | Updated locally + sent to sheet |
| Delete entry | Removed from localStorage | Removed locally + from sheet |
| Load on startup | Read from localStorage | Fetch from sheet, cache locally, fall back to cache if offline |
| Search / Filter | Runs on local data | Runs on local data (loaded from sheet) |
| Import JSON | Replaces local data | Replaces local data + syncs to sheet |
| Clear all | Clears localStorage | Clears localStorage + sheet |

## Usage tips

- Use the domain filter dropdown or click a **quick domain preset** button to show only terms from a specific domain.
- Click **Review Mode** to quiz yourself. The review queue uses your current search/filter/sort settings.
- The **mini domain buttons** inside the Add/Edit form quickly fill in the domain field.
- Click **Settings** to configure or change the Google Sheets API URL.
- The connection indicator in the top banner shows sync status (green = connected, red = offline, grey = not configured).
- Keyboard shortcut: press `Escape` to close any open modal.
