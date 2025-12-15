import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Bot, User, Sparkles, Clock, Target } from 'lucide-react';
import { createHyperionSession } from '../services/gemini';
import { ChatMessage } from '../types';
import ReactMarkdown from 'react-markdown';
import { GenerateContentResponse } from '@google/genai';

interface HyperionChatProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HyperionChat: React.FC<HyperionChatProps> = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Hola. Soy **Hyperion**, tu estratega logístico. ¿En qué fase de la prospección te encuentras hoy? Puedo ayudarte a planificar tu jornada o diseñar secuencias de seguimiento.',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatSessionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize Chat Session once
  useEffect(() => {
    if (!chatSessionRef.current) {
      chatSessionRef.current = createHyperionSession();
    }
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = async (textOverride?: string) => {
    const textToSend = textOverride || input;
    if (!textToSend.trim() || isTyping) return;

    const newUserMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: textToSend,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, newUserMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const result = await chatSessionRef.current.sendMessageStream({ message: textToSend });
      
      let fullResponseText = '';
      const responseId = (Date.now() + 1).toString();
      
      // Add placeholder for streaming message
      setMessages(prev => [...prev, {
        id: responseId,
        role: 'model',
        text: '',
        timestamp: new Date()
      }]);

      for await (const chunk of result) {
        const c = chunk as GenerateContentResponse;
        const textChunk = c.text || '';
        fullResponseText += textChunk;
        
        setMessages(prev => prev.map(msg => 
          msg.id === responseId ? { ...msg, text: fullResponseText } : msg
        ));
      }
    } catch (error) {
      console.error("Hyperion Error:", error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: '⚠️ Hubo un error de conexión. Por favor intenta de nuevo.',
        timestamp: new Date()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[450px] bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-50 flex flex-col border-l border-slate-200">
      {/* Header */}
      <div className="bg-slate-900 text-white p-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500 rounded-lg">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-lg tracking-wide">HYPERION</h2>
            <p className="text-xs text-slate-300">Asistente Estratégico Logístico</p>
          </div>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-slate-700 rounded-full transition-colors">
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 bg-slate-50 space-y-4 custom-scrollbar">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div className={`
              w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1
              ${msg.role === 'model' ? 'bg-indigo-600 text-white' : 'bg-slate-300 text-slate-600'}
            `}>
              {msg.role === 'model' ? <Bot size={16} /> : <User size={16} />}
            </div>
            
            <div className={`
              max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm
              ${msg.role === 'model' 
                ? 'bg-white text-slate-800 border border-slate-200 rounded-tl-none' 
                : 'bg-blue-600 text-white rounded-tr-none'
              }
            `}>
              {msg.role === 'model' ? (
                <div className="prose prose-sm max-w-none prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-indigo">
                  <ReactMarkdown>{msg.text}</ReactMarkdown>
                </div>
              ) : (
                msg.text
              )}
              <span className={`text-[10px] block mt-1 ${msg.role === 'model' ? 'text-slate-400' : 'text-blue-200'}`}>
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        {isTyping && (
           <div className="flex items-center gap-2 text-slate-400 text-xs ml-12">
             <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></span>
             <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce delay-75"></span>
             <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce delay-150"></span>
             Hyperion está escribiendo...
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Actions */}
      <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex gap-2 overflow-x-auto custom-scrollbar">
        <button 
          onClick={() => handleSendMessage("Dame 3 pautas estratégicas para ejecutar mi prospección en una jornada de 8 horas.")}
          className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-white border border-indigo-200 text-indigo-700 rounded-full text-xs font-medium hover:bg-indigo-50 transition-colors shadow-sm"
        >
          <Clock size={12} /> Estrategia 8 Horas
        </button>
        <button 
          onClick={() => handleSendMessage("Diseña un paso a paso para hacer seguimiento y análisis a los 2 o 3 días.")}
          className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-white border border-emerald-200 text-emerald-700 rounded-full text-xs font-medium hover:bg-emerald-50 transition-colors shadow-sm"
        >
          <Target size={12} /> Plan Seguimiento
        </button>
        <button 
          onClick={() => handleSendMessage("Escribe un script corto para llamar a una planta de reciclaje.")}
          className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-full text-xs font-medium hover:bg-slate-100 transition-colors shadow-sm"
        >
          <Sparkles size={12} /> Script Llamada
        </button>
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-slate-200">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Pregunta a Hyperion..."
            disabled={isTyping}
            className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!input.trim() || isTyping}
            className="p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md shadow-indigo-200"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};