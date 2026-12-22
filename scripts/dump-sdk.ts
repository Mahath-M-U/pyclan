// Dumps the SDK guides as JSON for scripts/check-sdk.py.
import { SDK_BY_PLATFORM } from '../src/sdk/index'
console.log(JSON.stringify(SDK_BY_PLATFORM))
