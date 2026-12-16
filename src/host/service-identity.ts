import { asRecord } from './record.js'

export function serviceIdentityOf(service: unknown): unknown {
  return asRecord(service)?.identity ?? service
}
