/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { extractStructuredData, ExtractedInfo } from './services/gemini';
import { cn } from './lib/utils';
import { supabase } from './lib/supabase';
import { 
  ClipboardList, 
  Loader2, 
  User, 
  IdCard, 
  Mail, 
  Briefcase, 
  Info, 
  Trash2, 
  Sparkles,
  ArrowRight,
  Database
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [input, setInput] = useState('');
  const [results, setResults] = useState<ExtractedInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleProcess = async () => {
    if (!input.trim()) return;
    
    setIsLoading(true);
    setError(null);
    let extractedData: ExtractedInfo[] = [];

    try {
      extractedData = await extractStructuredData(input);
      setResults(extractedData);
      
      if (extractedData.length === 0) {
        setError("No structured data could be extracted. Try providing more context.");
        setIsLoading(false);
        return;
      }
    } catch (err: any) {
      setError(`AI extraction failed: ${err.message || "Please check your connection or try again."}`);
      console.error("Extraction error:", err);
      setIsLoading(false);
      return;
    }

    // Try saving to Supabase separately
    try {
      setIsSaving(true);
      const { error: sbError } = await supabase
        .from('extractions')
        .insert(extractedData.map(item => ({
          name: item.name,
          person_id: item.id,
          email: item.email,
          role: item.role,
          additional_info: item.additionalInfo,
          raw_text: input
        })));
      
      if (sbError) {
        console.error('Supabase save error:', sbError.message);
        // We don't set the main error state here because we want to keep the results visible
      }
    } catch (err) {
      console.error('Supabase unexpected error:', err);
    } finally {
      setIsSaving(false);
      setIsLoading(false);
    }
  };

  const clearAll = () => {
    setInput('');
    setResults([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-indigo-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <ClipboardList className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-bold text-xl tracking-tight text-slate-800">TextStructurer <span className="text-indigo-600">AI</span></h1>
          </div>
          <div className="flex items-center gap-4 text-sm font-medium text-slate-500">
            {isSaving && (
              <span className="flex items-center gap-1.5 text-indigo-600 animate-pulse">
                <Database className="w-4 h-4" />
                Syncing...
              </span>
            )}
            <span className="hidden sm:inline">Powered by Gemini 3</span>
            <button 
              onClick={clearAll}
              className="flex items-center gap-1.5 hover:text-red-600 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Clear
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Input Section */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                Raw Messy Text
              </h2>
              <span className="text-xs text-slate-400 uppercase tracking-wider font-bold">Input</span>
            </div>
            
            <div className="relative group">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste your messy text here... e.g. 'John Doe (ID: 12345) works as a dev. Also Jane Smith with ID 99887 is a manager...'"
                className="w-full h-[400px] p-6 bg-white border border-slate-200 rounded-2xl shadow-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all resize-none text-slate-700 leading-relaxed"
              />
              <div className="absolute bottom-4 right-4">
                <button
                  onClick={handleProcess}
                  disabled={isLoading || !input.trim()}
                  className={cn(
                    "flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white transition-all shadow-lg shadow-indigo-200",
                    isLoading || !input.trim() 
                      ? "bg-slate-300 cursor-not-allowed shadow-none" 
                      : "bg-indigo-600 hover:bg-indigo-700 active:scale-95"
                  )}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      Extract Data
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              </div>
            </div>
            <p className="text-sm text-slate-500 italic">
              Tip: You can paste lists, emails, or random notes. The AI will try its best to find names and IDs.
            </p>
          </section>

          {/* Results Section */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-indigo-500" />
                Structured Results
              </h2>
              <span className="text-xs text-slate-400 uppercase tracking-wider font-bold">Output</span>
            </div>

            <div className="min-h-[400px] space-y-4">
              <AnimatePresence mode="wait">
                {isLoading ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center h-full py-20 space-y-4"
                  >
                    <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
                    <p className="text-slate-500 font-medium animate-pulse">Analyzing your text...</p>
                  </motion.div>
                ) : results.length > 0 ? (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="grid grid-cols-1 gap-4"
                  >
                    {results.map((person, idx) => (
                      <motion.div 
                        key={idx}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm hover:shadow-md transition-shadow group"
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                              <User className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="font-bold text-slate-800">{person.name}</h3>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                          {person.id && (
                            <div className="flex items-start gap-2 text-slate-600">
                              <IdCard className="w-4 h-4 text-slate-400 mt-0.5" />
                              <div className="flex flex-wrap gap-1">
                                {person.id.split(',').map((id, i) => (
                                  <span key={i} className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                                    {id.trim()}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          {person.email && (
                            <div className="flex items-start gap-2 text-slate-600">
                              <Mail className="w-4 h-4 text-slate-400 mt-0.5" />
                              <div className="flex flex-col">
                                {person.email.split(',').map((email, i) => (
                                  <span key={i} className="truncate">{email.trim()}</span>
                                ))}
                              </div>
                            </div>
                          )}
                          {person.role && (
                            <div className="flex items-start gap-2 text-slate-600">
                              <Briefcase className="w-4 h-4 text-slate-400 mt-0.5" />
                              <div className="flex flex-col">
                                {person.role.split(',').map((role, i) => (
                                  <span key={i}>{role.trim()}</span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {person.additionalInfo && (
                          <div className="mt-4 pt-4 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
                            <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-slate-300" />
                            <div className="space-y-1">
                              {person.additionalInfo.split('\n').map((line, i) => (
                                <p key={i} className="leading-relaxed">{line.trim()}</p>
                              ))}
                            </div>
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </motion.div>
                ) : error ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-red-50 border border-red-100 p-6 rounded-2xl text-center"
                  >
                    <p className="text-red-600 font-medium">{error}</p>
                  </motion.div>
                ) : (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center h-full py-20 text-center space-y-4 border-2 border-dashed border-slate-200 rounded-2xl"
                  >
                    <div className="bg-slate-50 p-4 rounded-full">
                      <ClipboardList className="w-8 h-8 text-slate-300" />
                    </div>
                    <div className="max-w-xs">
                      <p className="text-slate-400 font-medium">Your structured data will appear here after processing.</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-6xl mx-auto px-4 py-12 border-t border-slate-200 mt-12">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-slate-500">
          <p>© 2026 TextStructurer AI. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-indigo-600 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">Documentation</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
