const BASE_URL = "https://api.axur.com/gateway/1.0/api";

export class AxurClient {
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  async get(path: string, params?: Record<string, string | undefined>): Promise<unknown> {
    const fullUrl = `${BASE_URL}${path}`;
    const url = new URL(fullUrl);

    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== "") {
          url.searchParams.append(key, value);
        }
      }
    }

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Axur API error ${response.status}: ${body}`);
    }

    return response.json();
  }
}
