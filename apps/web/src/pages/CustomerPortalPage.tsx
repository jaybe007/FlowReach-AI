import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  LifeBuoy,
  BookOpen,
  CheckCircle,
  Clock,
  Send,
  Star,
  LogOut,
  Plus,
  HelpCircle,
  Search,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

export const CustomerPortalPage: React.FC = () => {
  const [token, setToken] = useState<string>(() => localStorage.getItem('flowreach_portal_token') || '');
  const [email, setEmail] = useState<string>('');
  const [customerNumber, setCustomerNumber] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  // Ticket submission state
  const [showNewTicketModal, setShowNewTicketModal] = useState<boolean>(false);
  const [ticketSubject, setTicketSubject] = useState<string>('');
  const [ticketDesc, setTicketDesc] = useState<string>('');
  const [ticketCategory, setTicketCategory] = useState<string>('technical_support');

  // Survey state
  const [feedbackScore, setFeedbackScore] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState<string>('');
  const [surveySubmitted, setSurveySubmitted] = useState<boolean>(false);

  const fetchDashboard = async (authToken: string) => {
    try {
      setLoading(true);
      const res = await apiClient.get<any>('/customer-portal/dashboard', {
        headers: { 'x-portal-token': authToken },
      });
      setDashboard(res);
    } catch (err: any) {
      setToken('');
      localStorage.removeItem('flowreach_portal_token');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchDashboard(token);
    }
  }, [token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await apiClient.post<any>('/customer-portal/auth/session', {
        email,
        customerNumber,
      });
      setToken(res.sessionToken);
      localStorage.setItem('flowreach_portal_token', res.sessionToken);
      fetchDashboard(res.sessionToken);
    } catch (err: any) {
      setAuthError(err.message || 'Invalid customer number or authorized contact email.');
    }
  };

  const handleLogout = () => {
    setToken('');
    setDashboard(null);
    localStorage.removeItem('flowreach_portal_token');
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post(
        '/customer-portal/tickets',
        {
          subject: ticketSubject,
          description: ticketDesc,
          category: ticketCategory,
        },
        { headers: { 'x-portal-token': token } },
      );
      setShowNewTicketModal(false);
      setTicketSubject('');
      setTicketDesc('');
      fetchDashboard(token);
    } catch (err: any) {
      alert(`Ticket submission failed: ${err.message}`);
    }
  };

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 dark:bg-gray-950">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-xl dark:border-gray-800 dark:bg-gray-900">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">Customer Portal Access</h1>
            <p className="mt-1 text-xs text-gray-500">
              Sign in with your assigned Customer ID and authorized contact email.
            </p>
          </div>

          {authError && (
            <div className="mt-4 rounded-lg bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Customer Number</label>
              <input
                type="text"
                required
                placeholder="e.g. CUST-A1B2C3D4"
                value={customerNumber}
                onChange={(e) => setCustomerNumber(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 p-2.5 text-sm uppercase dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Authorized Contact Email</label>
              <input
                type="email"
                required
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 p-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm"
            >
              Sign In to Portal
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (loading || !dashboard) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 dark:bg-gray-950">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Portal Nav Header */}
        <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Client Portal</span>
            <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {dashboard.customer.companyName}
            </h1>
            <p className="text-xs text-gray-500">
              Welcome, {dashboard.contact?.firstName} {dashboard.contact?.lastName} ({dashboard.contact?.email}) • ID: {dashboard.customer.customerNumber}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center space-x-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* 10-Stage Onboarding Progress */}
        {dashboard.onboarding && (
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Enterprise Onboarding Milestones</h2>
                <p className="text-xs text-gray-500">
                  Track project deliverables and transition to live operations.
                </p>
              </div>
              <Badge variant="info">{dashboard.onboarding.progressPercent}% Completed</Badge>
            </div>

            <div className="w-full bg-gray-200 h-2.5 rounded-full dark:bg-gray-700">
              <div
                className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${dashboard.onboarding.progressPercent}%` }}
              ></div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 pt-2">
              {dashboard.onboarding.tasks?.map((t: any) => (
                <div
                  key={t.id}
                  className={`p-3 rounded-xl border text-xs ${
                    t.status === 'completed'
                      ? 'border-emerald-200 bg-emerald-50/50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-300'
                      : t.status === 'in_progress'
                      ? 'border-indigo-200 bg-indigo-50/50 text-indigo-800 dark:border-indigo-900/50 dark:bg-indigo-950/20 dark:text-indigo-300'
                      : 'border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>Stage {t.stageIndex}</span>
                    {t.status === 'completed' && <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />}
                  </div>
                  <div className="mt-1 font-medium line-clamp-1">{t.title}</div>
                  <div className="mt-1 text-[10px] capitalize opacity-80">{t.status.replace('_', ' ')}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Support Tickets Section */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white flex items-center space-x-2">
                <LifeBuoy className="h-5 w-5 text-indigo-600" />
                <span>Your Support Tickets</span>
              </h2>
              <p className="text-xs text-gray-500">
                Submit requests and communicate directly with dedicated support engineers.
              </p>
            </div>
            <button
              onClick={() => setShowNewTicketModal(true)}
              className="flex items-center space-x-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Submit Ticket</span>
            </button>
          </div>

          <div className="divide-y divide-gray-200 dark:divide-gray-800 border-t pt-2">
            {dashboard.tickets?.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-500">No support tickets submitted.</div>
            ) : (
              dashboard.tickets.map((ticket: any) => (
                <div key={ticket.id} className="py-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-indigo-600">{ticket.ticketNumber}</span>
                    <Badge variant={ticket.status === 'resolved' ? 'success' : 'info'}>{ticket.status.replace('_', ' ')}</Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{ticket.subject}</h3>
                  <p className="text-xs text-gray-600 dark:text-gray-300">{ticket.description}</p>
                  {ticket.comments?.length > 0 && (
                    <div className="mt-2 space-y-1.5 bg-gray-50 dark:bg-gray-800/40 p-3 rounded-lg text-xs">
                      <span className="font-semibold text-gray-500">Latest Reply:</span>
                      <p className="text-gray-700 dark:text-gray-300">{ticket.comments[ticket.comments.length - 1].content}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Knowledge Base Self-Service Articles */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-4">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white flex items-center space-x-2">
            <BookOpen className="h-5 w-5 text-indigo-600" />
            <span>Featured Knowledge Base Guides</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {dashboard.featuredArticles?.map((art: any) => (
              <div key={art.id} className="p-4 rounded-xl border border-gray-100 dark:border-gray-800 text-xs space-y-1.5">
                <span className="text-indigo-600 font-semibold capitalize">{art.category.replace('_', ' ')}</span>
                <h4 className="font-semibold text-gray-900 dark:text-white line-clamp-1">{art.title}</h4>
                <div className="text-gray-400 text-[10px]">{art.viewCount} views</div>
              </div>
            ))}
          </div>
        </div>

        {/* Client Satisfaction Widget */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 text-center space-y-3">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">How is your experience with FlowReach AI?</h2>
          <p className="text-xs text-gray-500">Your feedback helps our product and customer success teams serve you better.</p>
          {surveySubmitted ? (
            <div className="p-3 bg-emerald-50 text-emerald-700 text-xs font-medium rounded-lg">
              Thank you for sharing your feedback with us!
            </div>
          ) : (
            <div className="flex justify-center space-x-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => {
                    setFeedbackScore(star);
                    setSurveySubmitted(true);
                  }}
                  className="p-2 text-amber-400 hover:scale-125 transition"
                >
                  <Star className={`h-8 w-8 ${feedbackScore >= star ? 'fill-amber-400' : 'text-gray-300'}`} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* New Ticket Modal */}
      {showNewTicketModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900 space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Submit Support Ticket</h2>
            <form onSubmit={handleSubmitTicket} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="Summary of the issue..."
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Category</label>
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                >
                  <option value="technical_support">Technical Support</option>
                  <option value="billing_enquiry">Billing & Invoices</option>
                  <option value="account_assistance">Account & SSO Assistance</option>
                  <option value="feature_request">Feature Request</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Description</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide complete details..."
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 p-3 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewTicketModal(false)}
                  className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
