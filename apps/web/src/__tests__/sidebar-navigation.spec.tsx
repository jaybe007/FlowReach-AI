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

  it('hides Cloud Current platform-admin and org-admin items from STAFF users', () => {
    const html = renderToStaticMarkup(
      <Sidebar
        currentPath="/dashboard"
        onNavigate={jest.fn()}
        user={{
          id: 'usr-staff',
          email: 'staff@acme.test',
          firstName: 'Sam',
          lastName: 'Staff',
          isSuperAdmin: false,
          isEmailVerified: true,
          roles: ['STAFF'],
          permissions: [],
        }}
      />,
    );

    expect(html).toContain('Dashboard');
    expect(html).toContain('Self-Service Portal');
    expect(html).toContain('Profile Settings');

    expect(html).not.toContain('SaaS Admin Console');
    expect(html).not.toContain('Platform Revenue Admin');
    expect(html).not.toContain('Commercial Catalogue');
    expect(html).not.toContain('Compliance &amp; Audit');
    expect(html).not.toContain('DevOps &amp; Operations');
    expect(html).not.toContain('Organisation Settings');
    expect(html).not.toContain('Bot Administration');
    expect(html).not.toContain('Billing &amp; Quotas');
  });

  it('shows org-admin and billing items to ORG_OWNER while hiding SUPER_ADMIN items', () => {
    const html = renderToStaticMarkup(
      <Sidebar
        currentPath="/billing"
        onNavigate={jest.fn()}
        user={{
          id: 'usr-owner',
          email: 'owner@acme.test',
          firstName: 'Olivia',
          lastName: 'Owner',
          isSuperAdmin: false,
          isEmailVerified: true,
          roles: ['ORG_OWNER'],
          permissions: [],
        }}
      />,
    );

    expect(html).toContain('Organisation Settings');
    expect(html).toContain('User Management');
    expect(html).toContain('Billing &amp; Quotas');
    expect(html).toContain('Enterprise Licensing');
    expect(html).toContain('Bot Administration');

    expect(html).not.toContain('SaaS Admin Console');
    expect(html).not.toContain('Platform Revenue Admin');
    expect(html).not.toContain('Commercial Catalogue');
    expect(html).not.toContain('Compliance &amp; Audit');
    expect(html).not.toContain('DevOps &amp; Operations');
  });

  it('shows all Cloud Current governance and catalogue routes to SUPER_ADMIN users', () => {
    const html = renderToStaticMarkup(
      <Sidebar
        currentPath="/admin/catalogue"
        onNavigate={jest.fn()}
        user={{
          id: 'usr-super',
          email: 'admin@cloudcurrent.com',
          firstName: 'Super',
          lastName: 'Admin',
          isSuperAdmin: true,
          isEmailVerified: true,
          roles: ['SUPER_ADMIN'],
          permissions: [],
        }}
      />,
    );

    expect(html).toContain('Commercial Catalogue');
    expect(html).toContain('SaaS Admin Console');
    expect(html).toContain('Compliance &amp; Audit');
    expect(html).toContain('DevOps &amp; Operations');
  });
});
