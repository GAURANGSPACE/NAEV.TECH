import handler from '../../api/admin.js';
import adapter from '../../lib/netlify-adapter.cjs';
export const config={path:'/api/admin'};
export default async (request)=>adapter.adapt(handler,request);
