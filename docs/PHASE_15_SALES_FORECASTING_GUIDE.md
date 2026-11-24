# PHASE 15 SALES FORECASTING GUIDE

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 15  
**Topic:** Probabilistic Multi-Scenario Sales & Revenue Forecasting

---

## 1. Methodology

FlowReach AI implements an ensemble probabilistic forecasting model combining historical run-rate moving averages with pipeline stage probability weighting and Monte Carlo simulations (up to 1,000 iterations).

### 1.1 Formulaic Formulation
For any forecast horizon of $H$ months:
$$\text{Expected Value} = 0.4 \times (\text{Historical Monthly Run Rate} \times H) + 0.6 \times \sum_{i=1}^{N} (V_i \times P_i)$$
Where:
- $V_i$ is the estimated value of open deal $i$.
- $P_i$ is the stage or calibrated win probability of deal $i$.

### 1.2 Scenario Bands
1. **Conservative (P10):** Set to $\text{Expected Value} \times 0.78$. Represents adverse market conditions, extended procurement cycles, and low inbound lead velocity.
2. **Expected (P50):** The calibrated mean projection based on pipeline conversion history.
3. **Optimistic (P90):** Set to $(\text{Expected Value} \times 1.32) + (0.2 \times \text{Total Unweighted Pipeline})$. Represents expedited executive buy-in and high close velocity.

---

## 2. Channel & Dimensional Breakdowns

Each forecast run automatically decomposes the total projection into operational sub-dimensions:
- **Direct Inbound & Telegram Bot (52% typical allocation):** High velocity, lowest shortfall risk (0.12).
- **Outreach & Cold Email (28% typical allocation):** Moderate velocity, medium shortfall risk (0.25).
- **Partner & Enterprise Integrations (20% typical allocation):** High ticket values, moderate shortfall risk (0.18).

---

## 3. Storage and Audit

Forecast runs are persisted in `ai_forecast_runs` and breakdown rows in `ai_forecast_results`. Historical accuracy is tracked by comparing forecasted periods against realized `sales_opportunities` with `status: 'won'`.
