import React from 'react';

interface HistoryTabProps {
    auditLogs: any[];
}

export const HistoryTab: React.FC<HistoryTabProps> = ({ auditLogs }) => {
    return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-500">
            <div className="p-6 border-b border-gray-100">
                <h3 className="text-lg font-bold text-gray-900">Recent Movements</h3>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-50/50 text-xs uppercase font-semibold text-gray-500 border-b border-gray-100">
                        <tr>
                            <th className="px-6 py-4">Date</th>
                            <th className="px-6 py-4">Type</th>
                            <th className="px-6 py-4">Ref</th>
                            <th className="px-6 py-4">Product ID</th>
                            <th className="px-6 py-4 text-right">Qty</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {auditLogs.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-gray-500">No audit logs found.</td>
                            </tr>
                        ) : (
                            auditLogs.map((log, i) => (
                                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center px-2 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-md">
                                            {log.movementType}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">{log.referenceId || '--'}</td>
                                    <td className="px-6 py-4 font-mono text-xs">{log.productId.slice(0, 8)}...</td>
                                    <td className="px-6 py-4 text-right font-medium text-gray-900">{log.quantity}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
