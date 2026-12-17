import handler from '../../api/config.js';
import adapter from '../../lib/netlify-adapter.cjs';
export const config={path:'/api/config'};
export default async (request)=>adapter.adapt(handler,request);
