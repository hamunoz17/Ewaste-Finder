import React from 'react';
import { Lead } from '../types';
import { Phone, Mail, MapPin, Building2, ExternalLink, Globe } from 'lucide-react';

interface LeadTableProps {
  leads: Lead[];
}

export const LeadTable: React.FC<LeadTableProps> = ({ leads }) => {
  // Helper to safely parse and format URLs
  const getSafeUrl = (urlStr: string) => {
    if (!urlStr || typeof urlStr !== 'string') return null;
    
    // Check for "not available" type strings
    const lower = urlStr.toLowerCase();
    if (lower.includes('no disponible') || lower.includes('n/a') || lower === '' || lower.includes('unknown')) return null;

    try {
      // Ensure protocol exists for URL constructor
      let urlToParse = urlStr.trim();
      // If it doesn't start with http/https, add https://
      if (!/^https?:\/\//i.test(urlToParse)) {
        urlToParse = `https://${urlToParse}`;
      }
      
      const urlObj = new URL(urlToParse);
      
      return {
        href: urlToParse,
        hostname: urlObj.hostname.replace(/^www\./, '')
      };
    } catch (e) {
      // Return null if still invalid
      return null;
    }
  };

  if (leads.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="mx-auto w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-4">
          <Building2 className="w-6 h-6 text-slate-400" />
        </div>
        <h3 className="text-lg font-medium text-slate-900">Sin resultados estructurados</h3>
        <p className="text-slate-500 mt-1 max-w-sm mx-auto">
          No se pudo analizar la tabla automáticamente. Por favor, revisa la pestaña de "Respuesta de Texto" para ver los datos sin procesar.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 shadow-sm bg-white">
      <div className="overflow-x-auto custom-scrollbar">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Empresa</th>
              <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Ubicación</th>
              <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Sector</th>
              <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Contacto</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {leads.map((lead, idx) => {
              const safeUrl = getSafeUrl(lead.website);
              
              return (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg">
                        {(lead.name && lead.name.length > 0) ? lead.name.charAt(0).toUpperCase() : '#'}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-semibold text-slate-900 line-clamp-1">{lead.name}</div>
                        {safeUrl ? (
                          <a 
                            href={safeUrl.href} 
                            target="_blank" 
                            rel="noreferrer" 
                            className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 mt-0.5"
                          >
                            <Globe size={12} />
                            {safeUrl.hostname}
                            <ExternalLink size={10} className="ml-0.5 opacity-50" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400 mt-0.5 block truncate max-w-[150px]">
                            {lead.website || 'N/A'}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-slate-600">
                      <MapPin size={16} className="mr-1.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate max-w-[150px]">{lead.city}, {lead.state}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {lead.industry || 'Logística'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col gap-1.5">
                      {lead.phone && lead.phone !== 'No disponible' && (
                        <div className="flex items-center text-xs text-slate-600">
                          <Phone size={12} className="mr-1.5 text-slate-400" />
                          <span className="truncate max-w-[140px]" title={lead.phone}>{lead.phone}</span>
                        </div>
                      )}
                      {lead.email && lead.email !== 'No disponible' && (
                        <div className="flex items-center text-xs text-slate-600">
                          <Mail size={12} className="mr-1.5 text-slate-400" />
                          <a href={`mailto:${lead.email}`} className="hover:text-blue-600 hover:underline truncate max-w-[140px]" title={lead.email}>
                            {lead.email}
                          </a>
                        </div>
                      )}
                      {(!lead.phone && !lead.email) && <span className="text-xs text-slate-400">-</span>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};