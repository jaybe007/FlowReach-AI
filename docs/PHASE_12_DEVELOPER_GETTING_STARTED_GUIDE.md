# FlowReach AI – Phase 12 Developer Getting Started Guide
## Quickstart Guide for Integrating External Systems with FlowReach AI

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  

---

## 1. Introduction

Welcome to the FlowReach AI Developer Platform. FlowReach AI exposes comprehensive programmatic interfaces enabling developers, partners, and enterprise customers to integrate lead discovery, CRM, pipeline management, automated outreach, and customer success workflows.

---

## 2. Generating Your First API Key

1. Log into your FlowReach AI dashboard (`https://app.flowreach.ai`).
2. Navigate to **Enterprise Integrations** -> **Developer Portal** (`/developers`).
3. Click **Generate New API Key**.
4. Enter a memorable name (e.g., `Zapier Ingestion Key`) and select your required scopes (e.g., `leads:read`, `leads:write`).
5. Set an optional expiration window and click **Create Key**.
6. **IMPORTANT:** Copy your plaintext API key immediately (`fr_live_...`). FlowReach AI hashes this key using SHA-256 upon generation and will never display it again.

---

## 3. Making Your First API Call

### 3.1 cURL
```bash
curl -X GET "https://api.flowreach.ai/api/v1/leads?limit=10" \
  -H "Authorization: Bearer fr_live_9f8e7d6c5b4a3a2b1c0d9e8f" \
  -H "Content-Type: application/json"
```

### 3.2 TypeScript / Node.js
```typescript
import axios from 'axios';

const FLOWREACH_API_KEY = process.env.FLOWREACH_API_KEY!;
const client = axios.create({
  baseURL: 'https://api.flowreach.ai/api/v1',
  headers: {
    Authorization: `Bearer ${FLOWREACH_API_KEY}`,
    'Content-Type': 'application/json',
  },
});

async function fetchActiveLeads() {
  const response = await client.get('/leads', {
    params: { limit: 25, status: 'QUALIFIED' },
  });
  console.log('Leads fetched:', response.data.data);
}

fetchActiveLeads();
```

### 3.3 Python
```python
import os
import requests

API_KEY = os.environ.get("FLOWREACH_API_KEY")
headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

response = requests.get(
    "https://api.flowreach.ai/api/v1/leads",
    headers=headers,
    params={"limit": 25}
)

if response.status_code == 200:
    leads = response.json().get("data", [])
    print(f"Retrieved {len(leads)} leads.")
else:
    print(f"Error {response.status_code}: {response.text}")
```

### 3.4 PHP
```php
<?php
$apiKey = getenv('FLOWREACH_API_KEY');

$ch = curl_init('https://api.flowreach.ai/api/v1/leads?limit=25');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Authorization: Bearer ' . $apiKey,
    'Content-Type: application/json'
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($httpCode === 200) {
    $result = json_decode($response, true);
    print_r($result['data']);
} else {
    echo "Request failed with HTTP {$httpCode}: {$response}";
}
```

---

## 4. Next Steps
- Review [PHASE_12_API_AUTHENTICATION_GUIDE.md](file:///c:/xampp/htdocs/FlowReachAI/docs/PHASE_12_API_AUTHENTICATION_GUIDE.md) for details on permissions and scoped access.
- Review [PHASE_12_WEBHOOK_ARCHITECTURE_GUIDE.md](file:///c:/xampp/htdocs/FlowReachAI/docs/PHASE_12_WEBHOOK_ARCHITECTURE_GUIDE.md) to receive real-time notifications for CRM and pipeline events.
