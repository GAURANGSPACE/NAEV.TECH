import handler from '../../api/register.js';
import adapter from '../../lib/netlify-adapter.cjs';
export const config={path:'/api/register'};
export default async (request)=>adapter.adapt(handler,request);
