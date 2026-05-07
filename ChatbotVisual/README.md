# Power BI Chatbot Visual

A custom Power BI visual that provides an AI-powered chatbot interface for querying and analyzing data from Fabric lakehouses.

## Features

- **Interactive Chat Interface**: Ask questions about your business data
- **Fabric Lakehouse Integration**: Connects directly to your Fabric lakehouse data
- **Azure OpenAI Integration**: Powered by Azure OpenAI for intelligent responses
- **Conversation History**: Maintains context across multiple messages
- **Data-Aware**: Provides insights based on your actual lakehouse data

## Prerequisites

- Node.js 16+ and npm
- Power BI Desktop
- Azure subscription with:
  - Azure OpenAI API access
  - Fabric workspace with lakehouse
- Power BI custom visual development environment

## Installation

1. Clone or download this project
2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   ```bash
   cp .env.example .env
   ```

4. Update `.env` with your configuration:
   - Azure OpenAI API key and endpoint
   - Fabric workspace and lakehouse IDs
   - Power BI credentials

## Development

### Build the Project

```bash
npm run build
```

### Watch Mode (for development)

```bash
npm run dev
```

### Create Power BI Visual Package

```bash
npm run pbiviz
```

## Configuration

### Environment Variables

- `AZURE_OPENAI_API_KEY`: Your Azure OpenAI API key
- `AZURE_OPENAI_ENDPOINT`: Your Azure OpenAI endpoint URL
- `AZURE_OPENAI_DEPLOYMENT_NAME`: Your deployment name
- `FABRIC_WORKSPACE_ID`: Your Fabric workspace ID
- `FABRIC_LAKEHOUSE_ID`: Your lakehouse ID
- `POWERBI_CLIENT_ID`: Your Power BI application client ID
- `POWERBI_CLIENT_SECRET`: Your Power BI application secret
- `POWERBI_TENANT_ID`: Your Azure tenant ID

## Project Structure

```
src/
├── components/        # React components (ChatbotComponent)
├── services/         # Business logic (Lakehouse, OpenAI, Chatbot services)
├── types/            # TypeScript type definitions
└── visual/           # Power BI visual wrapper
```

## Usage

1. Build the visual: `npm run build`
2. Package it: `npm run pbiviz`
3. Add to Power BI Desktop via custom visual import
4. Configure with your Fabric lakehouse connection
5. Ask questions about your data!

## Example Questions

- "What are the top 5 sales by region?"
- "Show me the trend of product sales over time"
- "Which customers have the highest lifetime value?"
- "Summarize the key metrics for this month"

## Troubleshooting

### "Cannot find module" errors
- Run `npm install` to install all dependencies

### Authentication errors
- Verify your Azure credentials in `.env`
- Ensure your Power BI app has proper permissions
- Check that your Fabric workspace is accessible

### Data not loading
- Verify your lakehouse ID and workspace ID
- Ensure the lakehouse tables are accessible
- Check Azure OpenAI API key and endpoint

## Security Notes

- Never commit `.env` file with real credentials
- Use Azure Key Vault for production deployments
- Limit API key scopes to minimum required permissions
- Enable authentication in Power BI settings

## License

MIT

## Support

For issues or questions, please open an issue in the repository.
