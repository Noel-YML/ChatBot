import axios, { AxiosInstance } from 'axios';
import { LakehouseConnection, DataContext } from '../types/index';

export class FabricLakehouseService {
  private apiClient: AxiosInstance;
  private connection: LakehouseConnection;

  constructor(connection: LakehouseConnection) {
    this.connection = connection;
    this.apiClient = axios.create({
      baseURL: 'https://api.powerbi.com/v1.0/myorg',
      headers: {
        'Authorization': `Bearer ${connection.accessToken}`,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Get tables from the lakehouse
   */
  async getTables(): Promise<string[]> {
    try {
      const response = await this.apiClient.get(
        `/workspaces/${this.connection.workspaceId}/lakehouses/${this.connection.lakehouseId}/tables`
      );
      return response.data.value.map((table: any) => table.name);
    } catch (error) {
      console.error('Error fetching tables:', error);
      throw error;
    }
  }

  /**
   * Get data context from a table for the AI model
   */
  async getDataContext(tableName: string, limit: number = 10): Promise<DataContext> {
    try {
      // Query the table schema and sample data
      const response = await this.apiClient.post(
        `/workspaces/${this.connection.workspaceId}/lakehouses/${this.connection.lakehouseId}/query`,
        {
          query: `SELECT TOP ${limit} * FROM ${tableName}`,
        }
      );

      const data = response.data.rows;
      const columns = response.data.schema.map((col: any) => col.name);

      return {
        tableName,
        columns,
        sampleData: data,
        dataDescription: `Table ${tableName} with columns: ${columns.join(', ')}`,
      };
    } catch (error) {
      console.error(`Error fetching data context for ${tableName}:`, error);
      throw error;
    }
  }

  /**
   * Execute a SQL query on the lakehouse
   */
  async executeQuery(query: string): Promise<any> {
    try {
      const response = await this.apiClient.post(
        `/workspaces/${this.connection.workspaceId}/lakehouses/${this.connection.lakehouseId}/query`,
        { query }
      );
      return response.data;
    } catch (error) {
      console.error('Error executing query:', error);
      throw error;
    }
  }
}
