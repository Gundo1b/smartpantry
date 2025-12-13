import React, { useState, useEffect } from 'react';
import { InventoryItem, AppTab, AuthState, User } from './types';
import InventoryView from './components/InventoryView';
import ChefView from './components/ChefView';
import ChatView from './components/ChatView';
import SettingsView from './components/SettingsView';
import CameraCapture from './components/CameraCapture';
import Login from './components/Login';
import Register from './components/Register';
import { supabase, getUserId } from './services/supabaseClient';

// Simple UUID generator for optimistic updates/local fallback
const generateId = () => Math.random().toString(36).substr(2, 9);

function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.INVENTORY);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [isProcessingCamera, setIsProcessingCamera] = useState(false);
  const [manualInput, setManualInput] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [authState, setAuthState] = useState<AuthState>({ user: null, loading: true });
  const [authView, setAuthView] = useState<'login' | 'register'>('login');

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      if (supabase) {
        const { data: { user } } = await supabase.auth.getUser();
        setAuthState({ user: user ? { id: user.id, email: user.email || '' } : null, loading: false });
      } else {
        setAuthState({ user: null, loading: false });
      }
    };

    checkAuth();

    // Listen for auth changes
    if (supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        setAuthState({
          user: session?.user ? { id: session.user.id, email: session.user.email || '' } : null,
          loading: false
        });
      });

      return () => subscription.unsubscribe();
    }
  }, []);

  // Load inventory from Supabase or local storage when auth is ready
  useEffect(() => {
    const loadInventory = async () => {
      if (authState.loading) return; // Wait for auth to be ready
      
      setIsLoading(true);
      const userId = await getUserId();
      
      let loadedItems: InventoryItem[] = [];
      
      // Try Supabase first (if authenticated)
      if (supabase && authState.user) {
        try {
          const { data, error } = await supabase
            .from('inventory')
            .select('*')
            .eq('user_id', userId)
            .order('added_at', { ascending: false });

          if (!error && data) {
            loadedItems = data.map(d => ({
              id: d.id,
              name: d.name,
              addedAt: new Date(d.added_at).getTime()
            }));
            
            // Save to local storage as backup
            localStorage.setItem(`smart_pantry_inventory_${userId}`, JSON.stringify(loadedItems));
          } else {
            console.error("Failed to load from Supabase:", error);
          }
        } catch (err) {
          console.error("Error loading from Supabase:", err);
        }
      }
      
      // Fallback to local storage if Supabase failed or no authenticated user
      if (loadedItems.length === 0) {
        const localData = localStorage.getItem(`smart_pantry_inventory_${userId}`);
        if (localData) {
          try {
            loadedItems = JSON.parse(localData);
          } catch (err) {
            console.error("Error parsing local storage data:", err);
            loadedItems = [];
          }
        }
      }
      
      setInventory(loadedItems);
      setIsLoading(false);
    };

    loadInventory();
  }, [authState.user, authState.loading]); // Re-run when auth state changes

  const addItems = async (names: string[]) => {
    const timestamp = Date.now();
    const userId = await getUserId();

    // Create optimistic items
    const newItems: InventoryItem[] = names.map(name => ({
      id: generateId(), // Temporary ID
      name,
      addedAt: timestamp
    }));

    // Optimistic UI update
    setInventory(prev => {
      const updatedInventory = [...newItems, ...prev];
      // Save to local storage as backup
      localStorage.setItem(`smart_pantry_inventory_${userId}`, JSON.stringify(updatedInventory));
      return updatedInventory;
    });

    if (supabase && authState.user) {
      // Prepare payload for Supabase
      const dbRows = newItems.map(item => ({
        name: item.name,
        added_at: new Date(item.addedAt).toISOString(),
        user_id: userId
      }));

      const { data, error } = await supabase
        .from('inventory')
        .insert(dbRows)
        .select();

      if (error) {
        console.error("Error adding to Supabase:", error);
        // Keep local storage backup
      } else if (data) {
        // Update state with actual IDs from DB (optional)
        // For now, keep optimistic state
      }
    }
  };

  const removeItems = async (id: string) => {
    const userId = await getUserId();
    
    // Optimistic UI Update
    setInventory(prev => {
      const updatedInventory = prev.filter(item => item.id !== id);
      // Save to local storage as backup
      localStorage.setItem(`smart_pantry_inventory_${userId}`, JSON.stringify(updatedInventory));
      return updatedInventory;
    });

    if (supabase && authState.user) {
      const { error } = await supabase
        .from('inventory')
        .delete()
        .eq('id', id);
        
      if (error) {
        console.error("Error deleting from Supabase:", error);
      }
    }
  };

  const clearInventory = async () => {
    if(window.confirm("Are you sure you want to clear your pantry?")) {
      const userId = await getUserId();
      
      // Optimistic UI Update
      setInventory([]);
      // Clear local storage
      localStorage.setItem(`smart_pantry_inventory_${userId}`, JSON.stringify([]));

      if (supabase && authState.user) {
        const { error } = await supabase
          .from('inventory')
          .delete()
          .eq('user_id', userId);

        if (error) console.error("Error clearing Supabase:", error);
      }
    }
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    addItems([manualInput.trim()]);
    setManualInput("");
  };

  const handleLogin = () => {
    // Auth state will be updated by the auth listener
  };

  const handleRegister = () => {
    // Auth state will be updated by the auth listener
  };

  const handleLogout = () => {
    setAuthState({ user: null, loading: false });
    setActiveTab(AppTab.INVENTORY);
  };

  // Show loading screen while checking auth
  if (authState.loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  // Show login/register if not authenticated
  if (!authState.user) {
    return authView === 'login' ? (
      <Login
        onLogin={handleLogin}
        onSwitchToRegister={() => setAuthView('register')}
      />
    ) : (
      <Register
        onRegister={handleRegister}
        onSwitchToLogin={() => setAuthView('login')}
      />
    );
  }

  // Show main app if authenticated
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans selection:bg-emerald-800 selection:text-emerald-50">
      
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-10 bg-slate-900/90 backdrop-blur-md border-b border-slate-700 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-600 text-white p-1.5 rounded-lg">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
               <path fillRule="evenodd" d="M10 2a4 4 0 00-4 4v1H5a1 1 0 00-.994.89l-1 9A1 1 0 004 18h12a1 1 0 001-1.11l-1-9A1 1 0 0015 7h-1V6a4 4 0 00-4-4zm2 5V6a2 2 0 10-4 0v1h4zm-6 3a1 1 0 112 0 1 1 0 01-2 0zm7-1a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd" />
             </svg>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">SmartPantry</h1>
        </div>
        <div className="flex gap-2">
           {isLoading && (
             <div className="flex items-center justify-center">
                <svg className="animate-spin h-4 w-4 text-emerald-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
             </div>
           )}
           <div className="text-xs font-semibold text-emerald-400 bg-emerald-900/30 px-2 py-1 rounded-full border border-emerald-800">
             AI Powered
           </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="pt-20 px-6 pb-28 max-w-2xl mx-auto min-h-screen">
        
        {activeTab === AppTab.INVENTORY && (
          <div className="space-y-6">
            
            {/* Input Section */}
            <div className="space-y-3">
              <CameraCapture 
                onItemsFound={(items) => addItems(items)} 
                isProcessing={isProcessingCamera}
                setIsProcessing={setIsProcessingCamera}
              />
              
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-slate-900 text-slate-400">or add manually</span>
                </div>
              </div>

              <form onSubmit={handleManualAdd} className="flex gap-2">
                <input 
                  type="text" 
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="e.g. Milk, Rice..."
                  className="flex-1 px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-800 shadow-md text-slate-100"
                />
                <button 
                  type="submit" 
                  disabled={!manualInput.trim()}
                  className="bg-slate-800 text-white px-5 py-3 rounded-xl font-semibold hover:bg-slate-700 disabled:opacity-50 transition-colors shadow-md"
                >
                  Add
                </button>
              </form>
            </div>

            <InventoryView 
              items={inventory} 
              onRemove={removeItems} 
              onClear={clearInventory}
            />
          </div>
        )}

        {activeTab === AppTab.CHEF && (
          <ChefView inventory={inventory} />
        )}

        {activeTab === AppTab.CHAT && (
          <ChatView inventory={inventory} />
        )}

        {activeTab === AppTab.SETTINGS && (
          <SettingsView user={authState.user!} onLogout={handleLogout} />
        )}

      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-700 px-6 py-2 pb-6 z-20 flex justify-around shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <button 
          onClick={() => setActiveTab(AppTab.INVENTORY)}
          className={`flex flex-col items-center p-2 rounded-xl transition-all w-20
            ${activeTab === AppTab.INVENTORY ? 'text-emerald-400 bg-emerald-900/30' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
          </svg>
          <span className="text-xs font-medium">Pantry</span>
        </button>

        <button 
          onClick={() => setActiveTab(AppTab.CHEF)}
          className={`flex flex-col items-center p-2 rounded-xl transition-all w-20
            ${activeTab === AppTab.CHEF ? 'text-emerald-400 bg-emerald-900/30' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <span className="text-xs font-medium">Chef</span>
        </button>

        <button 
          onClick={() => setActiveTab(AppTab.CHAT)}
          className={`flex flex-col items-center p-2 rounded-xl transition-all w-20
            ${activeTab === AppTab.CHAT ? 'text-emerald-400 bg-emerald-900/30' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
          <span className="text-xs font-medium">Chat</span>
        </button>

        <button 
          onClick={() => setActiveTab(AppTab.SETTINGS)}
          className={`flex flex-col items-center p-2 rounded-xl transition-all w-20
            ${activeTab === AppTab.SETTINGS ? 'text-emerald-400 bg-emerald-900/30' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="text-xs font-medium">Settings</span>
        </button>
      </nav>
    </div>
  );
}

export default App;