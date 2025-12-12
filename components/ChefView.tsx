import React, { useState, useEffect } from 'react';
import { InventoryItem, Recipe } from '../types';
import { suggestMeals } from '../services/geminiService';

interface ChefViewProps {
  inventory: InventoryItem[];
}

interface HistoryEntry {
  id: string;
  timestamp: number;
  recipes: Recipe[];
}

const ChefView: React.FC<ChefViewProps> = ({ inventory }) => {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // History State
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load history on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('smart_pantry_chef_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  const handleSuggest = async () => {
    if (inventory.length === 0) {
      setError("Please add items to your pantry first!");
      return;
    }

    setLoading(true);
    setError(null);
    setShowHistory(false); // Ensure we are looking at the main view

    try {
      const ingredientNames = inventory.map(i => i.name);
      const suggestions = await suggestMeals(ingredientNames);
      setRecipes(suggestions);

      // Save to history
      const newEntry: HistoryEntry = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        recipes: suggestions
      };
      
      const updatedHistory = [newEntry, ...history].slice(0, 20); // Keep last 20
      setHistory(updatedHistory);
      localStorage.setItem('smart_pantry_chef_history', JSON.stringify(updatedHistory));

    } catch (err) {
      setError("Chef is busy. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const restoreFromHistory = (entry: HistoryEntry) => {
    setRecipes(entry.recipes);
    setShowHistory(false);
  };

  const clearHistory = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Clear all recipe history?")) {
      setHistory([]);
      localStorage.removeItem('smart_pantry_chef_history');
    }
  };

  if (inventory.length === 0 && history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
         <div className="bg-emerald-100 p-4 rounded-full mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
         </div>
         <h3 className="text-xl font-bold text-slate-800 mb-2">Pantry Empty</h3>
         <p className="text-slate-500">Add some ingredients in the Inventory tab to get started!</p>
      </div>
    );
  }

  return (
    <div className="pb-24">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-6 text-white shadow-lg mb-6 relative overflow-hidden">
        
        {/* Decorative background element */}
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white opacity-10 rounded-full blur-xl pointer-events-none"></div>

        <div className="flex justify-between items-start mb-2 relative z-10">
          <h2 className="text-2xl font-bold">What's for Dinner?</h2>
          
          {/* History Toggle Button */}
          {history.length > 0 && (
            <button 
              onClick={() => setShowHistory(!showHistory)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all backdrop-blur-sm
                ${showHistory 
                  ? 'bg-white text-emerald-800 shadow-sm' 
                  : 'bg-white/20 text-white hover:bg-white/30'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {showHistory ? 'Close History' : 'History'}
            </button>
          )}
        </div>

        <p className="opacity-90 mb-6 text-sm relative z-10">Let AI create a menu based on your {inventory.length} ingredients.</p>
        
        {!showHistory && (
          <button 
            onClick={handleSuggest}
            disabled={loading}
            className="w-full py-3 bg-white text-emerald-700 font-bold rounded-xl hover:bg-emerald-50 transition-colors shadow-sm flex items-center justify-center gap-2 relative z-10"
          >
            {loading ? (
               <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
               </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
            )}
            {loading ? "Thinking..." : "Generate New Recipes"}
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm border border-red-100">
          {error}
        </div>
      )}

      {/* History View */}
      {showHistory ? (
        <div className="space-y-4 animate-fadeIn">
          <div className="flex justify-between items-center px-1 mb-2">
             <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wide">Previous Searches</h3>
             <button onClick={clearHistory} className="text-xs text-red-400 hover:text-red-600">Clear All</button>
          </div>
          
          {history.length === 0 ? (
            <p className="text-center text-slate-400 py-8">No history yet.</p>
          ) : (
            history.map((entry) => (
              <div 
                key={entry.id}
                onClick={() => restoreFromHistory(entry)}
                className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 hover:border-emerald-200 cursor-pointer transition-all active:scale-[0.98]"
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-medium text-slate-400">
                    {new Date(entry.timestamp).toLocaleDateString()} at {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="bg-emerald-50 text-emerald-600 text-[10px] px-2 py-0.5 rounded-full font-bold">
                    {entry.recipes.length} Recipes
                  </span>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {entry.recipes.slice(0, 3).map((r, idx) => (
                    <span key={idx} className="text-sm text-slate-700 font-medium truncate max-w-full">
                      • {r.name}
                    </span>
                  ))}
                  {entry.recipes.length > 3 && <span className="text-sm text-slate-400">...</span>}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Recipe List View */
        <div className="space-y-6">
          {recipes.length === 0 && !loading && (
             <div className="text-center py-12">
               <p className="text-slate-400">Tap "Generate New Recipes" to see what you can cook!</p>
             </div>
          )}
          
          {recipes.map((recipe, idx) => (
            <div key={idx} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-slideUp" style={{ animationDelay: `${idx * 100}ms` }}>
              <div className="p-5 border-b border-slate-50">
                 <div className="flex justify-between items-start mb-2">
                   <h3 className="text-xl font-bold text-slate-800 leading-tight">{recipe.name}</h3>
                   <span className={`px-2 py-1 rounded-md text-xs font-semibold
                     ${recipe.difficulty === 'Easy' ? 'bg-green-100 text-green-700' : 
                       recipe.difficulty === 'Medium' ? 'bg-yellow-100 text-yellow-700' : 
                       'bg-red-100 text-red-700'}`}>
                     {recipe.difficulty} • {recipe.timeMinutes}m
                   </span>
                 </div>
                 <p className="text-slate-500 text-sm leading-relaxed">{recipe.description}</p>
              </div>
              
              <div className="p-5 bg-slate-50/50">
                 <div className="mb-4">
                   <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Missing Ingredients</h4>
                   {recipe.missingIngredients.length > 0 ? (
                     <div className="flex flex-wrap gap-2">
                       {recipe.missingIngredients.map((ing, i) => (
                         <span key={i} className="px-2 py-1 bg-red-50 text-red-600 text-xs rounded border border-red-100">
                           {ing}
                         </span>
                       ))}
                     </div>
                   ) : (
                      <span className="text-xs text-green-600 font-medium">You have everything!</span>
                   )}
                 </div>

                 <div>
                   <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Instructions</h4>
                   <ol className="list-decimal list-outside pl-4 space-y-2 text-sm text-slate-700">
                     {recipe.instructions.map((step, i) => (
                       <li key={i}>{step}</li>
                     ))}
                   </ol>
                 </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ChefView;