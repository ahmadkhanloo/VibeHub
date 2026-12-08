export default import.meta.glob('./fa/*.json', { eager: true, import: 'default' }) as Record<string, Record<string, unknown>>;
