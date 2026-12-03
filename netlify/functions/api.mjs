import { getStore } from '@netlify/blobs';
import { createHandler } from './lib/handler.mjs';
// Same Netlify Functions/Blobs entry point as the reference, ACLINIC's isolated store names.
export default createHandler(() => getStore({
  name: ['deploy-preview','branch-deploy'].includes(process.env.CONTEXT) ? 'aclinic-v5-preview' : 'aclinic-v4-private',
  consistency: 'strong',
}),process.env);
