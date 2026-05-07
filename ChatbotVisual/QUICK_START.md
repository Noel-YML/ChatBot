# Power BI Chatbot Visual - Quick Start Guide

## ✅ Build the Visual

The visual must be compiled into a `.pbiviz` package before importing into Power BI Desktop.

### Prerequisites

- [Node.js 18+](https://nodejs.org/) installed
- Run once in the `ChatbotVisual` folder:

```powershell
npm install
```

### Build the package

```powershell
npm run build
```

This produces:
```
dist/ChatbotVisual1234567890ABCDEFGH.1.0.0.0.pbiviz
```

---

## 🚀 Import into Power BI Desktop

### Step 1: Enable Custom Visuals (if not already done)

In Power BI Desktop go to **File → Options and settings → Options → Security** and make sure **Custom visuals** are enabled.

### Step 2: Import the `.pbiviz` file

1. Open or create a Power BI report
2. In the **Visualizations** panel, click **"..."** (more options)
3. Select **Import a visual from a file**
4. Navigate to and select the **`.pbiviz` file** from the `dist/` folder — for example:
   ```
   ChatbotVisual\dist\ChatbotVisual1234567890ABCDEFGH.1.0.0.0.pbiviz
   ```
5. Click **Import**

> ⚠️ **Important**: Always import the `.pbiviz` file, NOT `visual.js`. Power BI only accepts `.pbiviz` packages.

The visual will now appear in your visualizations pane.

---

## ⚙️ Configuration

### Step 3: Configure Your Credentials

The chatbot needs Azure OpenAI and Fabric Lakehouse credentials. Set them on the `window` object before the visual initializes, or pass them via the visual's settings in the Format pane.

```javascript
window.AZURE_OPENAI_API_KEY = 'your_api_key_here';
window.AZURE_OPENAI_ENDPOINT = 'https://your-resource.openai.azure.com/';
window.AZURE_OPENAI_DEPLOYMENT_NAME = 'gpt-4o';
window.FABRIC_WORKSPACE_ID = 'your_workspace_id';
window.FABRIC_LAKEHOUSE_ID = 'your_lakehouse_id';
```

### Your Current Credentials (from .env):

```
Azure OpenAI:
- Endpoint: https://ai-reservation.openai.azure.com/
- Deployment: gpt-4o

Fabric Lakehouse:
- Workspace ID: 3e7e547f-95e5-462b-85a6-3842980e22b0
- Lakehouse ID: 517ad7ad-ee3b-475d-b2ec-130928f3ee29
```

**⚠️ SECURITY NOTE**: Never commit API keys to git. Use Azure Key Vault or Power BI's built-in authentication flows in production.

---

## 🔧 Development Mode (hot-reload)

```powershell
npm start
```

Then in Power BI Desktop, enable developer mode and point to `localhost:8080`.

---

## 📋 Usage Examples

Once the visual is running, try asking:

**Data Exploration:**
- "What tables are available?"
- "Show me the schema of the Sales table"
- "How many records are in Customers?"

**Analytics:**
- "What are total sales by region?"
- "Show me year-over-year growth"
- "What's the average order value?"

**Business Questions:**
- "Which products have the highest margin?"
- "Who are my top 10 customers?"
- "What's trending this quarter?"

---

## 🐛 Troubleshooting

### "Not a valid custom visual" error
- Make sure you are importing the `.pbiviz` file (from the `dist/` folder), **not** `visual.js`
- Rebuild with `npm run build` if the `dist/` folder is empty

### Visual doesn't load after import
- Check browser console (F12) for errors
- Verify all credentials are correct
- Ensure Power BI Desktop has custom visuals enabled

### "Cannot find module" errors when building
- Run `npm install` again
- Make sure Node.js 18+ is installed

### No data appears
- Verify workspace and lakehouse IDs
- Check that your tables exist in the lakehouse
- Ensure you have read permissions on the lakehouse

### OpenAI API errors
- Check API key is valid and not expired
- Verify endpoint URL format
- Check deployment name matches exactly
- Check Azure OpenAI quota

### Authentication failures
- Ensure you have Fabric access
- Check if token is expired
- Verify Power BI authentication is working

---

## 📞 Support

If you encounter issues:
1. Check the README.md
2. Review browser console errors (F12 in Power BI)
3. Verify all configuration values
4. Check Azure OpenAI and Fabric service status

