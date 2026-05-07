# Power BI Chatbot Visual - Setup Guide

## ✅ Project Status

Your custom Power BI chatbot visual has been successfully scaffolded and built! The project is ready for configuration and deployment.

### Completed Steps:
- ✅ Project structure created
- ✅ TypeScript/React configuration set up
- ✅ Core services implemented (Fabric Lakehouse, Azure OpenAI, Chatbot)
- ✅ React chatbot component with UI
- ✅ Dependencies installed
- ✅ Project successfully compiled to `dist/visual.js`

---

## 🔧 Configuration Steps

### 1. Set Up Environment Variables

Create a `.env` file in the project root (copy from `.env.example`):

```bash
# Azure OpenAI Configuration
AZURE_OPENAI_API_KEY=1X6dXo7d4u1ECxxam61Y4nO9ih0D52TfzMUnScGlMWWsbcFD8tWjJQQJ99BBACYeBjFXJ3w3AAABACOGosoa
AZURE_OPENAI_ENDPOINT=https://ai-reservation.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4o

# Fabric Lakehouse Configuration
FABRIC_WORKSPACE_ID=3e7e547f-95e5-462b-85a6-3842980e22b0
FABRIC_LAKEHOUSE_ID=517ad7ad-ee3b-475d-b2ec-130928f3ee29

# Power BI Configuration (optional)
POWERBI_CLIENT_ID=your_client_id
POWERBI_CLIENT_SECRET=your_client_secret
POWERBI_TENANT_ID=your_tenant_id
```

### 2. Get Your Fabric Workspace & Lakehouse IDs

1. Go to [Power BI Online](https://powerbi.microsoft.com)
2. Navigate to your workspace
3. Open your lakehouse
4. Check the URL: `https://app.powerbi.com/groups/{workspace_id}/lakehouses/{lakehouse_id}`

### 3. Set Up Azure OpenAI

1. Go to [Azure Portal](https://portal.azure.com)
2. Create an Azure OpenAI resource
3. Deploy a model (e.g., gpt-4, gpt-35-turbo)
4. Get your API key and endpoint from the resource

---

## 🚀 Development Commands

```bash
# Install dependencies
npm install

# Development mode (watch for changes)
npm run dev

# Production build
npm run build

# Clean the dist folder
npm run clean
```

---

## 📦 Project Structure

```
ChatbotVisual/
├── src/
│   ├── components/          # React components
│   │   ├── ChatbotComponent.tsx    # Main chat UI
│   │   └── ChatbotComponent.css    # Chat styling
│   ├── services/            # Business logic
│   │   ├── lakehouseService.ts     # Fabric integration
│   │   ├── openaiService.ts        # Azure OpenAI integration
│   │   └── chatbotService.ts       # Orchestration
│   ├── types/               # TypeScript definitions
│   │   └── index.ts
│   └── visual/              # Power BI visual wrapper
│       └── visual.ts
├── dist/                    # Compiled output
├── webpack.config.js        # Build configuration
├── tsconfig.json            # TypeScript configuration
├── package.json             # Dependencies
└── README.md                # Documentation
```

---

## 🔗 Integration with Power BI Desktop

### Option 1: Load from Local Path (Development)

1. Open Power BI Desktop
2. File → Options and Settings → Options
3. Security → Enable custom visuals from local files
4. Insert → Custom Visual → Import Custom Visual
5. Point to `dist/visual.js`

### Option 2: Package for Distribution

To create a `.pbiviz` package:

```bash
# Install Power BI visuals CLI
npm install -g powerbi-visuals-tools

# Create .pbiviz file
pbiviz package
```

---

## 🧪 Testing the Visual

1. Create a new Power BI report
2. Add your chatbot visual to a page
3. Ensure your configuration environment variables are set
4. Ask questions about your Fabric lakehouse data

Example questions:
- "What tables are in my lakehouse?"
- "Show me a summary of the data"
- "What's the total sales by region?"

---

## 🔐 Security Considerations

### Production Checklist:

- [ ] Never commit `.env` file with real credentials
- [ ] Use Azure Key Vault for sensitive data
- [ ] Enable authentication in Power BI settings
- [ ] Restrict API key access to minimum required scopes
- [ ] Use managed identities when possible
- [ ] Monitor API usage for cost management
- [ ] Implement rate limiting for OpenAI calls

### Token Security:

- Power BI will automatically handle AAD token acquisition
- Tokens are passed securely through the host API
- No credentials are stored in the visual code

---

## 🐛 Troubleshooting

### Module Not Found Errors

```bash
npm install
npm run build
```

### CSS Not Loading

Ensure webpack config includes CSS loaders:
```bash
npm install --save-dev style-loader css-loader
```

### Authentication Failures

1. Verify your Azure credentials in `.env`
2. Check that your Power BI app has necessary permissions
3. Ensure the lakehouse is accessible from your account

### OpenAI API Errors

- Verify API key is valid
- Check endpoint URL format
- Confirm deployment name exists
- Monitor rate limits and quotas

### Data Not Loading

- Verify workspace and lakehouse IDs
- Ensure tables exist in the lakehouse
- Check network connectivity
- Review browser console for detailed errors

---

## 📚 Next Steps

1. **Configure your credentials** in `.env`
2. **Test locally** with `npm run dev`
3. **Build production version** with `npm run build`
4. **Test in Power BI Desktop** with your custom visual
5. **Deploy to Power BI Online** when ready

---

## 💡 Advanced Customization

### Add Custom Data Sources

Edit `src/services/lakehouseService.ts` to add methods for specific data queries:

```typescript
async getTopCustomers(limit: number = 10): Promise<any> {
  return await this.executeQuery(`SELECT TOP ${limit} * FROM Customers ORDER BY Revenue DESC`);
}
```

### Customize Chat Styling

Edit `src/components/ChatbotComponent.css` to change colors, fonts, or layout.

### Add Conversation Features

Extend `ChatbotService` to add features like:
- Conversation history persistence
- User feedback on responses
- Custom prompt engineering
- Multi-language support

---

## 📞 Support

For issues or questions:
1. Check the README.md for detailed documentation
2. Review error messages in browser console
3. Verify all configuration variables are set correctly
4. Check Azure and Power BI service status pages

---

## 📝 License

MIT - Feel free to customize and extend this project for your needs!
