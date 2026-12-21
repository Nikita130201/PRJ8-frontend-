import { createSessionHandler } from '../../server/session.js';
import demo from '../../server/demo-key.json' with { type: 'json' };

export default createSessionHandler(demo.key);
