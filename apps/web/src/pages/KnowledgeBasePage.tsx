import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Search,
  Plus,
  Eye,
  ThumbsUp,
  ThumbsDown,
  Globe,
  Lock,
  Tag,
  ChevronRight,
  X,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

interface KnowledgeArticle {
  id: string;
  title: string;
  slug: string;
  category: string;
  content: string;
  tags: any;
  isPublished: boolean;
  isCustomerVisible: boolean;
  viewCount: number;
  createdAt: string;
  author?: { firstName: string; lastName: string; email: string };
}

export const KnowledgeBasePage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [selectedArticle, setSelectedArticle] = useState<KnowledgeArticle | null>(null);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [newArticle, setNewArticle] = useState({
    title: '',
    category: 'faq',
    content: '',
    isCustomerVisible: true,
    isPublished: true,
  });

  const fetchArticles = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<any>('/customer-success/knowledge/articles', {
        params: {
          search: search || undefined,
          category: categoryFilter || undefined,
        },
      });
      setArticles(res.items || []);
    } catch (err) {
      console.error('Failed to load articles', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, [search, categoryFilter]);

  const handleSelectArticle = async (art: KnowledgeArticle) => {
    try {
      const full = await apiClient.get<KnowledgeArticle>(`/customer-success/knowledge/articles/${art.id}`);
      setSelectedArticle(full);
    } catch (err) {
      console.error('Failed to load article detail', err);
    }
  };

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/customer-success/knowledge/articles', newArticle);
      setShowCreateModal(false);
      setNewArticle({
        title: '',
        category: 'faq',
        content: '',
        isCustomerVisible: true,
        isPublished: true,
      });
      fetchArticles();
    } catch (err: any) {
      alert(`Create article failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Customer Knowledge Base</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Publish guides, FAQs, and troubleshooting articles for self-service portal access and agent reference.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>New Article</span>
        </button>
      </div>

      {/* Search and Category Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search articles by title, keywords..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-transparent py-2 pl-9 pr-4 text-sm text-gray-900 placeholder-gray-400 focus:outline-none dark:border-gray-700 dark:text-white"
          />
        </div>
        <div className="flex space-x-2">
          {['', 'faq', 'troubleshooting', 'onboarding_guide', 'product_docs', 'policy'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                categoryFilter === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
              }`}
            >
              {cat === '' ? 'All Categories' : cat.replace('_', ' ').toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Grid: Article Directory & Viewer */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Article Cards */}
        <div className="lg:col-span-1 space-y-3">
          {loading ? (
            <div className="py-12 text-center text-sm text-gray-500">Loading articles...</div>
          ) : articles.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500">No articles found.</div>
          ) : (
            articles.map((art) => (
              <div
                key={art.id}
                onClick={() => handleSelectArticle(art)}
                className={`p-4 rounded-xl border border-gray-200 bg-white cursor-pointer transition shadow-sm hover:border-indigo-500 dark:border-gray-800 dark:bg-gray-900 ${
                  selectedArticle?.id === art.id ? 'border-indigo-600 bg-indigo-50/20' : ''
                }`}
              >
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span className="capitalize font-medium text-indigo-600 dark:text-indigo-400">
                    {art.category.replace('_', ' ')}
                  </span>
                  <div className="flex items-center space-x-2">
                    {art.isCustomerVisible ? (
                      <span className="flex items-center text-emerald-600" title="Visible on client portal">
                        <Globe className="h-3 w-3 mr-0.5" /> Portal
                      </span>
                    ) : (
                      <span className="flex items-center text-amber-600" title="Internal staff only">
                        <Lock className="h-3 w-3 mr-0.5" /> Internal
                      </span>
                    )}
                  </div>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-gray-900 dark:text-white line-clamp-1">{art.title}</h3>
                <p className="mt-1 text-xs text-gray-500 line-clamp-2">{art.content}</p>
                <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
                  <span className="flex items-center space-x-1">
                    <Eye className="h-3 w-3" />
                    <span>{art.viewCount} views</span>
                  </span>
                  <span>{new Date(art.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Article Viewer */}
        <div className="lg:col-span-2">
          {selectedArticle ? (
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-4">
              <div className="flex items-center justify-between border-b pb-4 dark:border-gray-800">
                <div>
                  <div className="flex items-center space-x-2 text-xs">
                    <span className="capitalize text-indigo-600 font-medium">
                      {selectedArticle.category.replace('_', ' ')}
                    </span>
                    <span className="text-gray-400">• Slug: {selectedArticle.slug}</span>
                  </div>
                  <h2 className="mt-1 text-xl font-bold text-gray-900 dark:text-white">{selectedArticle.title}</h2>
                </div>
                <div className="flex items-center space-x-2 text-xs text-gray-500">
                  <Eye className="h-4 w-4" />
                  <span>{selectedArticle.viewCount} Views</span>
                </div>
              </div>

              <div className="prose dark:prose-invert max-w-none text-sm leading-relaxed whitespace-pre-wrap text-gray-800 dark:text-gray-200">
                {selectedArticle.content}
              </div>

              <div className="border-t pt-4 text-xs text-gray-400 flex items-center justify-between dark:border-gray-800">
                <span>
                  Author: {selectedArticle.author ? `${selectedArticle.author.firstName} ${selectedArticle.author.lastName}` : 'FlowReach Team'}
                </span>
                <span>Published: {new Date(selectedArticle.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          ) : (
            <div className="flex h-96 items-center justify-center rounded-xl border border-dashed border-gray-300 p-12 text-center text-sm text-gray-500 dark:border-gray-700">
              Select an article on the left to read full documentation.
            </div>
          )}
        </div>
      </div>

      {/* Create Article Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900 space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Create Knowledge Article</h2>
            <form onSubmit={handleCreateArticle} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Article Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. How to Configure Telegram Bot Webhooks"
                  value={newArticle.title}
                  onChange={(e) => setNewArticle({ ...newArticle, title: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Category</label>
                <select
                  value={newArticle.category}
                  onChange={(e) => setNewArticle({ ...newArticle, category: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                >
                  <option value="faq">FAQ</option>
                  <option value="troubleshooting">Troubleshooting</option>
                  <option value="onboarding_guide">Onboarding Guide</option>
                  <option value="product_docs">Product Documentation</option>
                  <option value="policy">Policy & SLA</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Article Content (Markdown supported)</label>
                <textarea
                  rows={8}
                  required
                  placeholder="Write clear step-by-step documentation..."
                  value={newArticle.content}
                  onChange={(e) => setNewArticle({ ...newArticle, content: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-gray-300 p-3 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white font-mono"
                />
              </div>
              <div className="flex items-center space-x-6 text-xs text-gray-700 dark:text-gray-300">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newArticle.isCustomerVisible}
                    onChange={(e) => setNewArticle({ ...newArticle, isCustomerVisible: e.target.checked })}
                    className="rounded text-indigo-600"
                  />
                  <span>Customer Visible (Portal Access)</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newArticle.isPublished}
                    onChange={(e) => setNewArticle({ ...newArticle, isPublished: e.target.checked })}
                    className="rounded text-indigo-600"
                  />
                  <span>Published Immediately</span>
                </label>
              </div>
              <div className="flex justify-end space-x-3 pt-3 border-t dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Publish Article
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
