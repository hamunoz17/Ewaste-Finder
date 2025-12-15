import React, { useState } from 'react';
import { Search, Truck, Download, AlertCircle, Info, FileText, Table as TableIcon, Globe, ExternalLink, Database, Zap, Bot, MessageSquareText } from 'lucide-react';
import { LeadTable } from './components/LeadTable';
import { StateSelector } from './components/StateSelector';
import { HyperionChat } from './components/HyperionChat';
import { searchLeads } from './services/gemini';
import { Lead, TargetState, SearchState } from './types';
import ReactMarkdown from 'react-markdown';

export default function App() {
  const [selectedStates, setSelectedStates] = useState<TargetState[]>(['CA', 'TX']);
  const [isDeepSearch, setIsDeepSearch] = useState<boolean>(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [rawText, setRawText] = useState<string>("");
  const [sources, setSources] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'table' | 'raw'>('table');
  const [isChatOpen, setIsChatOpen] = useState(false);
  
  const [searchState, setSearchState] = useState<SearchState>({
    isLoading: false,
    error: null,
    hasSearched: false
  });

  const handleSearch = async () => {
    if (selectedStates.length === 0) return;

    setSearchState({ isLoading: true, error: null, hasSearched: true });
    setLeads([]);
    setRawText("");
    setSources([]);

    try {
      const { leads: fetchedLeads, rawText: text, sources: searchSources } = await searchLeads(selectedStates, isDeepSearch);
      setLeads(fetchedLeads);
      setRawText(text);
      setSources(searchSources);
      
      if (fetchedLeads.length === 0 && text) {
        setViewMode('raw');
      } else {
        setViewMode('table');
      }

      setSearchState({ isLoading: false, error: null, hasSearched: true });
    } catch (err: any) {
      setSearchState({ 
        isLoading: false, 
        error: "Error al conectar con Gemini. Por favor verifica tu API Key o intenta más tarde.", 
        hasSearched: true 
      });
    }
  };

  const handleExport = () => {
    if (leads.length === 0) return;
    
    const headers = ["Nombre", "Web", "Ciudad", "Estado", "Sector", "Teléfono", "Email"];
    const csvContent = [
      headers.join(","),
      ...leads.map(l => [
        `"${l.name}"`,
        `"${l.website}"`,
        `"${l.city}"`,
        `"${l.state}"`,
        `"${l.industry}"`,
        `"${l.phone}"`,
        `"${l.email}"`
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `eWaste_Leads_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Hyperion Chat Component */}
      <HyperionChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Truck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">eWaste Logistics Finder</h1>
              <p className="text-xs text-slate-500 font-medium">Buscador de cargas Dry Van 53ft</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsChatOpen(true)}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-sm font-medium transition-colors border border-indigo-200"
            >
              <Bot size={18} />
              <span>Hyperion Assistant</span>
            </button>
            <div className="hidden md:flex items-center text-sm text-slate-500">
               <span className="flex items-center gap-1"><span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> Gemini 2.5 Active</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Search Configuration Panel */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8 transition-all">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-3 space-y-6">
              <StateSelector 
                selectedStates={selectedStates} 
                onChange={setSelectedStates}
                disabled={searchState.isLoading}
              />

              <div className="flex items-center gap-4 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setIsDeepSearch(!isDeepSearch)}
                  disabled={searchState.isLoading}
                  className={`
                    flex items-center gap-3 px-4 py-2.5 rounded-lg border transition-all text-sm font-medium
                    ${isDeepSearch 
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }
                  `}
                >
                  <div className={`p-1 rounded-full ${isDeepSearch ? 'bg-indigo-200' : 'bg-slate-200'}`}>
                     {isDeepSearch ? <Database size={14} /> : <Zap size={14} />}
                  </div>
                  <div className="flex flex-col items-start">
                    <span>Modo: {isDeepSearch ? "Búsqueda Profunda (+300)" : "Búsqueda Rápida"}</span>
                    <span className="text-[10px] opacity-70 font-normal">
                      {isDeepSearch ? "Consulta estado por estado. Más lento." : "Consulta general rápida."}
                    </span>
                  </div>
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-end">
              <button
                onClick={handleSearch}
                disabled={searchState.isLoading || selectedStates.length === 0}
                className={`
                  w-full py-4 px-4 rounded-xl font-semibold text-white shadow-lg flex items-center justify-center gap-2 transition-all transform active:scale-95
                  ${searchState.isLoading || selectedStates.length === 0
                    ? 'bg-slate-300 cursor-not-allowed shadow-none' 
                    : isDeepSearch 
                      ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                      : 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'
                  }
                `}
              >
                {searchState.isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {isDeepSearch ? "Escaneando múltiples estados..." : "Analizando fuentes..."}
                  </>
                ) : (
                  <>
                    <Search className="w-5 h-5" />
                    {isDeepSearch ? "Iniciar Búsqueda Masiva" : "Buscar Clientes"}
                  </>
                )}
              </button>
              {isDeepSearch && (
                <p className="text-center text-xs text-indigo-500 mt-2 font-medium animate-pulse">
                  Puede tardar 1-2 minutos
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Error Message */}
        {searchState.error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-red-700">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p>{searchState.error}</p>
          </div>
        )}

        {/* Results Section */}
        {searchState.hasSearched && !searchState.isLoading && (
          <div className="space-y-6 animate-fade-in">
            
            <div className="flex items-center justify-between flex-wrap gap-4">
              <h2 className="text-2xl font-bold text-slate-800">
                Resultados Encontrados
                <span className={`ml-3 text-sm font-normal px-3 py-1 rounded-full ${leads.length > 50 ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>
                  {leads.length} empresas
                </span>
              </h2>

              <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg">
                <button
                  onClick={() => setViewMode('table')}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-2 transition-all ${viewMode === 'table' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  <TableIcon size={16} />
                  Tabla
                </button>
                <button
                  onClick={() => setViewMode('raw')}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-2 transition-all ${viewMode === 'raw' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  <FileText size={16} />
                  Texto Raw
                </button>
              </div>

              {leads.length > 0 && (
                <button 
                  onClick={handleExport}
                  className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Exportar CSV
                </button>
              )}
            </div>

            {/* View Mode Switcher */}
            {viewMode === 'table' ? (
              <LeadTable leads={leads} />
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm overflow-x-auto">
                 <h3 className="font-semibold text-slate-800 mb-4">Respuesta de Gemini:</h3>
                 <div className="prose prose-slate max-w-none">
                    <ReactMarkdown>{rawText}</ReactMarkdown>
                 </div>
              </div>
            )}

            {/* Sources / Grounding Information */}
            {sources.length > 0 && (
              <div className="mt-8 bg-blue-50/50 rounded-xl p-6 border border-blue-100">
                <h3 className="text-sm font-semibold text-blue-800 flex items-center gap-2 mb-3">
                  <Info className="w-4 h-4" />
                  Fuentes Consultadas (Grounding)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {sources.map((chunk, idx) => (
                    chunk.web?.uri ? (
                      <a 
                        key={idx}
                        href={chunk.web.uri}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 p-3 bg-white rounded-lg border border-blue-100 hover:border-blue-300 hover:shadow-sm transition-all text-xs text-slate-600 group"
                      >
                        <Globe className="w-3 h-3 text-blue-400 group-hover:text-blue-600" />
                        <span className="truncate flex-1">{chunk.web.title || chunk.web.uri}</span>
                        <ExternalLink className="w-3 h-3 text-slate-300 group-hover:text-blue-400" />
                      </a>
                    ) : null
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Floating Action Button for Mobile/General Access */}
      {!isChatOpen && (
        <button
          onClick={() => setIsChatOpen(true)}
          className="fixed bottom-6 right-6 p-4 bg-indigo-600 text-white rounded-full shadow-xl hover:bg-indigo-700 transition-transform hover:scale-110 z-50 flex items-center justify-center"
        >
          <MessageSquareText size={24} />
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
          </span>
        </button>
      )}
    </div>
  );
}