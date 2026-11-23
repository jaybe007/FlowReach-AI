# FLOWREACH AI – PREDICTIVE FORECASTING METHODOLOGY
## Ordinary Least Squares (OLS) Regression, Uncertainty Quantification & Governance

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 9 – Predictive Decision Intelligence  

---

## 1. Mathematical Foundations

FlowReach AI employs Ordinary Least Squares (OLS) linear trend regression to model business trajectories across historical periods and extrapolate them into near-term future horizons (1 to 12 months).

### 1.1 Regression Equation
The linear model is expressed as:
$$y = mx + b$$

where:
- $x$: The discrete time index ($x = 1, 2, \dots, N$).
- $y$: The observed metric value (e.g., confirmed revenue, ARR, win rate).
- $m$: The slope of the regression line representing the expected growth or contraction rate per period.
- $b$: The vertical intercept representing the baseline value at period $x = 0$.

### 1.2 Slope ($m$) and Intercept ($b$) Calculations
$$m = \frac{N \sum_{i=1}^N (x_i y_i) - \left(\sum_{i=1}^N x_i\right) \left(\sum_{i=1}^N y_i\right)}{N \sum_{i=1}^N x_i^2 - \left(\sum_{i=1}^N x_i\right)^2}$$

$$b = \frac{\sum_{i=1}^N y_i - m \sum_{i=1}^N x_i}{N}$$

---

## 2. Goodness-of-Fit & Uncertainty Bounds

### 2.1 Coefficient of Determination ($R^2$)
To convey the explanatory power of the historical trend, $R^2$ is computed as:
$$R^2 = 1 - \frac{SS_{\text{res}}}{SS_{\text{tot}}} = 1 - \frac{\sum_{i=1}^N (y_i - \hat{y}_i)^2}{\sum_{i=1}^N (y_i - \bar{y})^2}$$

- $R^2 \approx 1.0$: Strong linear fit; historical variance is almost entirely explained by temporal trend.
- $R^2 < 0.4$: High historical volatility; projections carry higher uncertainty.

### 2.2 Standard Error of the Estimate ($S_e$)
$$S_e = \sqrt{\frac{\sum_{i=1}^N (y_i - \hat{y}_i)^2}{N - 2}}$$

### 2.3 95% Confidence Intervals with Temporal Variance Expansion
Forecast uncertainty naturally expands as the projection horizon extends further from the observed data:
$$\text{Margin}_k = 1.96 \times S_e \times \sqrt{1 + \frac{1}{N} + \frac{(N + k - \bar{x})^2}{\sum_{i=1}^N (x_i - \bar{x})^2}}$$

For each projected step $k \in [1, \dots, H]$:
$$\text{Lower Bound}_k = \max(0, \hat{y}_k - \text{Margin}_k)$$
$$\text{Upper Bound}_k = \hat{y}_k + \text{Margin}_k$$

---

## 3. Data Sufficiency Governance Rules

To guard against statistically spurious extrapolations:
1. **Minimum Sample Size ($N \ge 3$):** A minimum of three consecutive historical periods (e.g. 3 months) must be recorded before mathematical projection is enabled.
2. **Safe Rejection Mode:** If $N < 3$:
   - Extrapolation is explicitly bypassed (`isDataSufficient: false`).
   - `forecastPoints` returns an empty array.
   - An explanatory note informs the user: *"Insufficient historical data. Statistical forecasting requires at least 3 consecutive periods of recorded activity."*

---

## 4. Regulatory Transparency & Disclaimers

All forecasting interfaces prominently display the following mandatory disclosure:
> *"Statistical projections are mathematical trend extrapolations based on historical data. They do not constitute guaranteed revenue, binding commitments, or financial advice. Market volatility, seasonality, and internal changes may impact actual performance."*
