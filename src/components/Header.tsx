import { FormInput, Inbox, BookOpen, Plus, Code, Sparkles } from 'lucide-react';

interface HeaderProps {
  activeTab: 'forms' | 'editor' | 'preview' | 'inbox' | 'cheatsheet';
  setActiveTab: (tab: 'forms' | 'editor' | 'preview' | 'inbox' | 'cheatsheet') => void;
  onNewForm: () => void;
  submissionCount: number;
  unreadCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onNewForm,
  unreadCount,
}) => {
  return (
    <header className="bg-slate-900 text-slate-100 border-b border-slate-800 sticky top-0 z-40 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('forms')}>
            <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
              <FormInput className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg text-white tracking-tight">Contact Form 7</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-medium border border-blue-500/30">
                  v6.2
                </span>
              </div>
              <p className="text-xs text-slate-400">WordPress Form Engine & Builder</p>
            </div>
          </div>

          {/* Nav Tabs */}
          <nav className="hidden md:flex items-center space-x-1">
            <button
              id="nav-tab-forms"
              onClick={() => setActiveTab('forms')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center space-x-1.5 ${
                activeTab === 'forms'
                  ? 'bg-slate-800 text-blue-400 border-b-2 border-blue-500'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <FormInput className="w-4 h-4" />
              <span>Contact Forms</span>
            </button>

            <button
              id="nav-tab-editor"
              onClick={() => setActiveTab('editor')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center space-x-1.5 ${
                activeTab === 'editor'
                  ? 'bg-slate-800 text-blue-400 border-b-2 border-blue-500'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Code className="w-4 h-4" />
              <span>Form Editor & Mail</span>
            </button>

            <button
              id="nav-tab-preview"
              onClick={() => setActiveTab('preview')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center space-x-1.5 ${
                activeTab === 'preview'
                  ? 'bg-slate-800 text-blue-400 border-b-2 border-blue-500'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>Live Form Tester</span>
            </button>

            <button
              id="nav-tab-inbox"
              onClick={() => setActiveTab('inbox')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center space-x-1.5 relative ${
                activeTab === 'inbox'
                  ? 'bg-slate-800 text-blue-400 border-b-2 border-blue-500'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Inbox className="w-4 h-4" />
              <span>Submissions Inbox</span>
              {unreadCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-blue-500 text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              id="nav-tab-cheatsheet"
              onClick={() => setActiveTab('cheatsheet')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center space-x-1.5 ${
                activeTab === 'cheatsheet'
                  ? 'bg-slate-800 text-blue-400 border-b-2 border-blue-500'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Tag Cheat Sheet</span>
            </button>
          </nav>

          {/* Action button */}
          <div className="flex items-center space-x-3">
            <button
              id="btn-header-add-new-form"
              onClick={onNewForm}
              className="inline-flex items-center px-3.5 py-2 border border-transparent rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              <span>Add New</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="flex md:hidden overflow-x-auto py-2 space-x-2 border-t border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('forms')}
            className={`px-2.5 py-1.5 rounded whitespace-nowrap ${activeTab === 'forms' ? 'bg-blue-600 text-white' : 'text-slate-300'}`}
          >
            Forms
          </button>
          <button
            onClick={() => setActiveTab('editor')}
            className={`px-2.5 py-1.5 rounded whitespace-nowrap ${activeTab === 'editor' ? 'bg-blue-600 text-white' : 'text-slate-300'}`}
          >
            Editor
          </button>
          <button
            onClick={() => setActiveTab('preview')}
            className={`px-2.5 py-1.5 rounded whitespace-nowrap ${activeTab === 'preview' ? 'bg-blue-600 text-white' : 'text-slate-300'}`}
          >
            Live Tester
          </button>
          <button
            onClick={() => setActiveTab('inbox')}
            className={`px-2.5 py-1.5 rounded whitespace-nowrap ${activeTab === 'inbox' ? 'bg-blue-600 text-white' : 'text-slate-300'}`}
          >
            Inbox {unreadCount > 0 ? `(${unreadCount})` : ''}
          </button>
          <button
            onClick={() => setActiveTab('cheatsheet')}
            className={`px-2.5 py-1.5 rounded whitespace-nowrap ${activeTab === 'cheatsheet' ? 'bg-blue-600 text-white' : 'text-slate-300'}`}
          >
            Cheat Sheet
          </button>
        </div>
      </div>
    </header>
  );
};
