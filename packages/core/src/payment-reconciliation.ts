import type pg from 'pg';
import { DomainError } from './index.js';
import { inspectHbarTransfer, type HbarTransferExpectation, type HbarTransferInspection } from './hedera-payment.js';

type TransferRow = {
  id: string; job_id: string | null; operation_id: string; direction: string; classification: string;
  network: string; asset: string; amount_atomic: string;
  tx_id: string | null; transfer_index: number | null;
  confirmation_state: string; payer: string | null; payee: string | null;
  quote_id: string | null;
  quote_network: string | null; quote_asset: string | null;
  quote_price_atomic: string | null; quote_pay_to: string | null;
};

const query = `SELECT t.*,q.id AS quote_id,q.network AS quote_network,q.asset AS quote_asset,
  q.price_atomic::text AS quote_price_atomic,q.pay_to AS quote_pay_to
  FROM payment_transfers t LEFT JOIN jobs j ON j.id=t.job_id
  LEFT JOIN quotes q ON q.id=j.quote_id WHERE t.id=$1`;

function expectation(row: TransferRow): HbarTransferExpectation {
  if (row.direction !== 'IN' || !['CUSTOMER_RECEIPT','OWNER_FUNDING','TESTNET_FUNDING'].includes(row.classification) ||
    !['PENDING','CONFIRMED'].includes(row.confirmation_state) || !row.tx_id ||
    row.transfer_index === null || !row.payer || !row.payee) throw new DomainError('PAYMENT_MISMATCH', 'Transfer is not eligible for HBAR reconciliation.');
  if (row.classification === 'CUSTOMER_RECEIPT') {
    if (!row.job_id || row.network !== row.quote_network || row.asset !== row.quote_asset ||
      row.amount_atomic !== row.quote_price_atomic || row.payee !== row.quote_pay_to)
      throw new DomainError('PAYMENT_MISMATCH', 'Customer transfer differs from the signed quote.');
  } else if (row.job_id) throw new DomainError('PAYMENT_MISMATCH', 'Funding must not be linked to a customer job.');
  return { network: row.network as 'hedera:testnet', asset: row.asset as '0.0.0',
    transactionId: row.tx_id, transferIndex: row.transfer_index,
    payer: row.payer, payee: row.payee, amountAtomic: row.amount_atomic };
}

function sameExpectation(a: HbarTransferExpectation, b: HbarTransferExpectation) {
  return a.network === b.network && a.asset === b.asset && a.transactionId === b.transactionId &&
    a.transferIndex === b.transferIndex && a.payer === b.payer && a.payee === b.payee &&
    a.amountAtomic === b.amountAtomic;
}

// Read, verify against the official mirror outside a transaction, then lock and
// recheck the DB row before committing an immutable chain observation. Caller
// supplies an exclusive client; this function owns its BEGIN/COMMIT.
export async function reconcileHbarTransfer(client: pg.PoolClient, transferId: string,
  mirrorBase: string): Promise<HbarTransferInspection> {
  if (!/^[0-9a-f-]{36}$/.test(transferId)) throw new DomainError('INVALID_SPEC', 'Invalid transfer ID.');
  const initial = await client.query<TransferRow>(query, [transferId]);
  if (!initial.rows[0]) throw new DomainError('PAYMENT_MISMATCH', 'Transfer unavailable.');
  const initialRow = initial.rows[0];
  const original = expectation(initialRow);
  const inspection = await inspectHbarTransfer(original, mirrorBase);
  if (inspection.state !== 'CONFIRMED') return inspection;
  try {
    await client.query('BEGIN');
    const current = await client.query<TransferRow>(`${query} FOR UPDATE OF t`, [transferId]);
    if (!current.rows[0] || current.rows[0].job_id !== initialRow.job_id ||
      current.rows[0].quote_id !== initialRow.quote_id ||
      current.rows[0].operation_id !== initialRow.operation_id ||
      current.rows[0].classification !== initialRow.classification ||
      current.rows[0].direction !== initialRow.direction ||
      !sameExpectation(original, expectation(current.rows[0])))
      throw new DomainError('PAYMENT_MISMATCH', 'Transfer changed during chain inspection.');
    const inserted = await client.query(`INSERT INTO payment_chain_observations(
      transfer_id,network,asset,tx_id,transfer_index,consensus_timestamp,
      amount_atomic,payer,payee,mirror_url)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      ON CONFLICT (transfer_id) DO NOTHING RETURNING transfer_id`, [
      transferId, original.network, original.asset, original.transactionId,
      original.transferIndex, inspection.consensusTimestamp, original.amountAtomic,
      original.payer, original.payee, inspection.mirrorUrl,
    ]);
    if (inserted.rowCount !== 1) {
      const existing = await client.query<{ tx_id: string; transfer_index: number; consensus_timestamp: string;
        amount_atomic: string; payer: string; payee: string; mirror_url: string }>(
        'SELECT tx_id,transfer_index,consensus_timestamp,amount_atomic::text,payer,payee,mirror_url FROM payment_chain_observations WHERE transfer_id=$1', [transferId]);
      const row = existing.rows[0];
      if (!row || row.tx_id !== original.transactionId || row.transfer_index !== original.transferIndex ||
        row.consensus_timestamp !== inspection.consensusTimestamp || row.amount_atomic !== original.amountAtomic ||
        row.payer !== original.payer || row.payee !== original.payee || row.mirror_url !== inspection.mirrorUrl)
        throw new DomainError('PAYMENT_MISMATCH', 'Stored chain observation conflicts with live mirror.');
    }
    await client.query(`UPDATE payment_transfers SET confirmation_state='CONFIRMED',observed_at=now()
      WHERE id=$1`, [transferId]);
    await client.query('COMMIT');
    return inspection;
  } catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; }
}
