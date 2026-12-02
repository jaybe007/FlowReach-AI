// ==============================================================================
// FLOWREACH AI — SIDEBAR NAVIGATION SSR RENDER TESTS
// Owner: Cloud Current International Limited
// ==============================================================================

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Sidebar } from '../components/layout/Sidebar';

describe('Sidebar Navigation Component', () => {
  it('renders Phase 22 commercial & governance routes alongside core workspace modules', () => {
    const html = renderToStaticMarkup(
      <Sidebar currentPath="/admin/compliance-audit" onNavigate={jest.fn()} />,
    );

    const expectedLabels = [
      'Dashboard',
      'Workflow Studio (P21)',
      'Marketing Command Centre',
      'Self-Service Portal',
      'Billing &amp; Quotas',
      'Plans &amp; Pricing',
      'Enterprise Licensing',
      'Platform Revenue Admin',
      'Global Tax Governance',
      'Licensing Governance',
      'SaaS Admin Console',
      'Revenue Intelligence',
      'Renewals &amp; Dunning',
      'Enterprise Contracts',
      'Compliance &amp; Audit',
    ];

    for (const label of expectedLabels) {
      expect(html).toContain(label);
    }

    // Active route highlight styling should be applied specifically to Compliance & Audit
    expect(html).toContain('bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold');
    expect(html).toMatch(
      /bg-brand-600 text-white shadow-sm shadow-brand-600\/30 font-semibold">.*?Compliance &amp; Audit<\/button>/,
    );
  });
});
