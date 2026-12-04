import { App, Flex, Space, Tag, Typography } from 'antd';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { downloadBlob } from '@core/utils/misc';
import { statusOptions } from '@ui/constants/statusMaps';
import DataTable from '@ui/components/DataTable/DataTable';
import FilterBar from '@ui/components/FilterBar';
import MoneyText from '@ui/components/MoneyText';
import PageHeader from '@ui/components/PageHeader';
import StatusTag from '@ui/components/StatusTag';
import useListQuery from '@ui/hooks/useListQuery';
import useUrlTableState from '@ui/hooks/useUrlTableState';
import { ACTION_LABELS, orderKeys, ordersApi } from '../api/orders.api';
import useRealtime from '@ui/hooks/useRealtime';
import { makeOrderColumns } from '../orderColumns';
import { printShippingLabel } from '../printShippingLabel';

export default function OrdersPage() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  // A new order, or a courier/customer change to one, shows up here at once; a reconnect refetches what was missed.
  const refreshOrders = () => queryClient.invalidateQueries({ queryKey: ['seller', 'orders'] });
  useRealtime('seller', { 'order:changed': refreshOrders, 'session:ready': refreshOrders });
  const state = useUrlTableState({ defaultSort: '-placedAt', defaultTab: 'all' });
  const [pendingId, setPendingId] = useState(null);

  const { rows, meta, loading, error, refetch, fetching } = useListQuery({
    queryKey: orderKeys.list({ ...state.queryParams, tab: state.tab }),
    url: '/orders',
    params: {
      ...state.queryParams,
      ...(state.tab && state.tab !== 'all' ? { stage: state.tab } : {}),
    },
  });

  const counts = meta?.counts ?? {};
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['seller', 'orders', 'list'] });

  const actionMut = useMutation({
    mutationFn: ({ id, action }) => ordersApi.action(id, action),
    onMutate: ({ id }) => setPendingId(id),
    onSuccess: (_d, { action }) => {
      message.success(`${ACTION_LABELS[action]} done.`);
      invalidate();
    },
    onError: (e) => message.error(e?.message ?? 'Could not update the order.'),
    onSettled: () => setPendingId(null),
  });

  const bulkMut = useMutation({
    mutationFn: ({ action, selection }) => ordersApi.bulk(action, selection),
    onSuccess: (res, { action }) => {
      message.success(
        `${ACTION_LABELS[action]}: ${res.done} done${res.failed ? `, ${res.failed} skipped` : ''}.`,
      );
      invalidate();
    },
    onError: (e) => message.error(e?.message ?? 'Bulk action failed.'),
  });

  const columns = makeOrderColumns({
    onAction: (row, action) => actionMut.mutate({ id: row.id, action }),
    onPrintLabel: (row) =>
      printShippingLabel(row.id).catch(() => message.error('Could not print the label. Please try again.')),
    pendingId,
  });

  const TABS = [
    { key: 'all', label: 'All', count: ['NEW', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'RTO', 'CANCELLED'].reduce((total, stage) => total + (counts[stage] ?? 0), 0) },
    { key: 'NEW', label: 'New', count: counts.NEW },
    { key: 'PROCESSING', label: 'To ship', count: counts.PROCESSING },
    { key: 'SHIPPED', label: 'Shipped', count: counts.SHIPPED },
    { key: 'DELIVERED', label: 'Delivered', count: counts.DELIVERED },
    { key: 'RTO', label: 'RTO', count: counts.RTO },
    { key: 'CANCELLED', label: 'Cancelled', count: counts.CANCELLED },
  ];

  return (
    <Flex vertical gap={12}>
      <PageHeader
        title="Orders"
        breadcrumbs={[{ label: 'Orders' }, { label: 'All Orders' }]}
        subtitle="Process new orders through to dispatch."
        tags={counts.breaching > 0 && <Tag color="red">{counts.breaching} overdue to dispatch</Tag>}
      />

      <FilterBar
        schema={[
          {
            key: 'status',
            label: 'Status',
            kind: 'multiSelect',
            options: statusOptions('orderItem'),
            width: 220,
          },
          {
            key: 'fulfillmentType',
            label: 'Fulfilment',
            kind: 'select',
            width: 170,
            options: [
              { value: 'SELLER', label: 'Self-ship' },
              { value: 'ARISE', label: 'Fulfilled by Arise' },
            ],
          },
          { key: 'slaBreached', label: 'Overdue only', kind: 'boolean' },
        ]}
        tableState={state}
        savedViews
        exportJob={{ resource: 'orders', label: 'Export orders' }}
        exportPerm="exports.job.create"
        searchPlaceholder="Search order ID, AWB or customer"
      />

      <DataTable
        tableId="seller-orders"
        columns={columns}
        rows={rows}
        meta={meta}
        loading={loading || fetching}
        error={error}
        onRetry={refetch}
        tableState={state}
        tabs={TABS}
        onRowClick={(row) => navigate(`/orders/${row.id}`)}
        selection={{
          getCheckboxProps: (row) => ({
            disabled: row.fulfillmentType === 'ARISE' || (!row.nextAction && !row.invoiceNo), // invoiced parcels can be selected to print
          }),
        }}
        bulkActions={[
          {
            key: 'confirm',
            label: 'Confirm',
            perm: 'orders.order.process',
            onClick: ({ selection }) => bulkMut.mutate({ action: 'confirm', selection }),
          },
          {
            key: 'ready-to-ship',
            label: 'Ready to ship',
            perm: 'orders.order.process',
            onClick: ({ selection }) => bulkMut.mutate({ action: 'ready-to-ship', selection }),
          },
          {
            key: 'print-invoices',
            label: 'Print invoices',
            onClick: async ({ selection }) => {
              const ids = Array.isArray(selection) ? selection : selection?.ids;
              if (!ids?.length) return message.info('Tick the orders to print; "select all matching" is not supported here.');
              try {
                downloadBlob(await ordersApi.printInvoices(ids), 'invoices.pdf');
              } catch {
                message.error('None of the selected orders has an invoice yet: it is issued when an order is ready to ship.');
              }
            },
          },
        ]}
        emptyProps={{
          title: 'No orders here yet',
          description: 'New orders will show up in this tab.',
        }}
        mobileCard={(row) => (
          <Flex vertical gap={6}>
            <Flex wrap justify="space-between" align="flex-start" gap={8}>
              <div style={{ minWidth: 0 }}>
                <Typography.Text strong>{row.orderId}</Typography.Text>
                <div>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {row.itemCount} item{row.itemCount === 1 ? '' : 's'} · {row.city ?? '—'}
                  </Typography.Text>
                </div>
              </div>
              <StatusTag domain="orderItem" code={row.status} />
            </Flex>
            <Space size={8} wrap>
              <MoneyText paise={row.totalPaise} strong />
              <Tag color={row.prepaid ? 'green' : 'orange'}>{row.prepaid ? 'Prepaid' : 'COD'}</Tag>
              {row.slaBreached && <Tag color="red">Overdue</Tag>}
            </Space>
          </Flex>
        )}
      />
    </Flex>
  );
}
