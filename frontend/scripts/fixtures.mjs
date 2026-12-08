// Test-only API fixtures used by scripts/screenshots.mjs to render the app
// pages without a running backend. They are never bundled into the app.
const now = Date.now()
const iso = (h) => new Date(now - h * 3600_000).toISOString()

export const alerts = [
  {
    id: 'a-1001', created_at: iso(1), source: 'windows', host: 'LAB2-PC-07', src_ip: '192.168.10.24', user: 'student01',
    category: 'Brute force', technique: { id: 'T1110', name: 'Brute Force' }, severity: 'high', status: 'awaiting_approval',
    if_score: 0.71, ae_score: 0.093,
    top_features: [{ name: 'failed_logins', value: 4.2 }, { name: 'distinct_users_per_ip', value: 2.8 }, { name: 'off_hours_flag', value: 1.1 }],
    explanation: 'Fixture explanation used for screenshots only.',
    sources: [{ ref: 'T1110', title: 'Brute Force' }],
    suggested_action: 'Block the source IP at the firewall and reset the account password.',
  },
  {
    id: 'a-1002', created_at: iso(3), source: 'firewall', host: null, src_ip: '10.0.4.18', user: null,
    category: 'Port scanning', technique: { id: 'T1046', name: 'Network Service Discovery' }, severity: 'medium', status: 'triaged',
    if_score: 0.62, ae_score: 0.041, top_features: [{ name: 'distinct_dst_ports', value: 3.9 }], explanation: null, sources: [], suggested_action: null,
  },
  {
    id: 'a-1003', created_at: iso(7), source: 'linux', host: 'srv-web-01', src_ip: '10.0.2.9', user: 'deploy',
    category: 'Privilege misuse', technique: null, severity: 'low', status: 'closed',
    if_score: 0.55, ae_score: 0.022, top_features: [{ name: 'privilege_events', value: 2.1 }], explanation: null, sources: [], suggested_action: null,
  },
  {
    id: 'a-1004', created_at: iso(12), source: 'network', host: 'core-sw-1', src_ip: null, user: null,
    category: 'Abnormal traffic volume', technique: null, severity: 'medium', status: 'dismissed',
    if_score: 0.58, ae_score: 0.051, top_features: [{ name: 'bytes_out', value: 2.6 }], explanation: null, sources: [], suggested_action: null,
  },
  {
    id: 'a-1005', created_at: iso(20), source: 'windows', host: 'LAB1-PC-12', src_ip: '192.168.10.40', user: 'student14',
    category: null, technique: null, severity: 'high', status: 'new',
    if_score: 0.69, ae_score: 0.088, top_features: [{ name: 'new_process_count', value: 3.3 }], explanation: null, sources: [], suggested_action: null,
  },
]

export const stats = {
  by_severity: { high: 2, medium: 2, low: 1 },
  by_source: [
    { source: 'firewall', count: 1 }, { source: 'windows', count: 2 }, { source: 'linux', count: 1 }, { source: 'network', count: 1 },
  ],
  over_time: Array.from({ length: 12 }, (_, i) => ({ time: iso(22 - i * 2), count: [0, 1, 0, 2, 1, 0, 1, 0, 0, 1, 0, 1][i] })),
  open_alerts: 3,
  awaiting_approval: 1,
}
