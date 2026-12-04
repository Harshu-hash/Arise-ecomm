import { App, Button, Card, Empty, Flex, Input, Tag, Typography } from 'antd';
import { PictureOutlined } from '@ant-design/icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { queryClient } from '@core/api/queryClient';
import DateText from '@ui/components/DateText';
import PageHeader from '@ui/components/PageHeader';
import useRealtime from '@ui/hooks/useRealtime';
import { chatApi, chatKeys } from '../api/chat.api';

const FALLBACK_POLL_MS = 15_000; // the socket hint is the fast path; this only covers a missed one
const TYPING_SHOW_MS = 4000;
const TYPING_SEND_MS = 2000;
const MAX_PHOTOS = 3;

/** Chat with Arise seller support: one open conversation, shared by everyone signed in under this seller account. */
export default function ChatPage() {
  const { message } = App.useApp();
  const [draft, setDraft] = useState('');
  const [photos, setPhotos] = useState([]); // { name, key } once uploaded
  const [uploading, setUploading] = useState(false);
  const [agentTyping, setAgentTyping] = useState(false);
  const endRef = useRef(null);
  const fileRef = useRef(null);
  const typingTimer = useRef(null);
  const lastTypingSent = useRef(0);

  const refresh = () => queryClient.invalidateQueries({ queryKey: chatKeys.mine });
  const socketRef = useRealtime('seller', {
    'sellerChat:changed': refresh,
    'session:ready': refresh,
    'sellerChat:typing': () => {
      setAgentTyping(true);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setAgentTyping(false), TYPING_SHOW_MS);
    },
  });
  useEffect(() => () => clearTimeout(typingTimer.current), []);

  const query = useQuery({ queryKey: chatKeys.mine, queryFn: chatApi.get, refetchInterval: FALLBACK_POLL_MS });
  const chat = query.data?.data ?? null;

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chat?.messages?.length]);

  const unread = chat?.unreadCount ?? 0;
  useEffect(() => {
    if (unread > 0) chatApi.markRead().then(refresh).catch(() => undefined);
  }, [unread]);

  const send = useMutation({
    mutationFn: () => chatApi.send({ body: draft.trim(), attachments: photos.map((photo) => photo.key) }),
    onSuccess: () => { setDraft(''); setPhotos([]); refresh(); },
    onError: (e) => message.error(e.message),
  });

  const pickPhotos = async (event) => {
    const files = [...event.target.files].slice(0, MAX_PHOTOS - photos.length);
    event.target.value = '';
    setUploading(true);
    try {
      const added = [];
      for (const file of files) added.push({ name: file.name, key: await chatApi.uploadPhoto(file) });
      setPhotos((current) => [...current, ...added]);
    } catch (error) {
      message.error(error.message || 'Could not upload that photo.');
    } finally {
      setUploading(false);
    }
  };

  const onDraft = (text) => {
    setDraft(text);
    if (text && Date.now() - lastTypingSent.current > TYPING_SEND_MS) {
      lastTypingSent.current = Date.now();
      socketRef.current?.emit('sellerChat:typing', {});
    }
  };
  const canSend = (draft.trim() || photos.length) && !uploading && !send.isPending;
  const submit = () => canSend && send.mutate();
  const ended = chat?.status === 'CLOSED';

  return (
    <Flex vertical gap={12}>
      <PageHeader
        title="Chat with Arise support"
        breadcrumbs={[{ label: 'Support' }, { label: 'Chat' }]}
        subtitle="Message us about an order, a payout, a listing, or report any issue. Our team replies here and by email."
      />
      <Card size="small" loading={query.isLoading}>
        <Flex vertical gap={8}>
          <Flex vertical gap={6} style={{ minHeight: 320, maxHeight: 480, overflowY: 'auto' }}>
            {!chat && !query.isLoading && <Empty description="No messages yet. Say hello below." image={Empty.PRESENTED_IMAGE_SIMPLE} />}
            {chat?.messages.map((m) => {
              const agent = m.authorType === 'AGENT';
              return (
                <Flex key={m.id} justify={agent ? 'flex-start' : 'flex-end'}>
                  <div style={{ maxWidth: '80%', padding: '6px 10px', borderRadius: 10, background: agent ? 'var(--ant-color-fill-secondary)' : 'var(--ant-color-primary)', color: agent ? 'inherit' : '#fff' }}>
                    {agent && <Tag style={{ marginBottom: 4 }}>Arise Seller Support</Tag>}
                    {m.attachments.map((photo) => (
                      <a key={photo.id} href={photo.url} target="_blank" rel="noreferrer">
                        <img src={photo.url} alt="Attachment" style={{ display: 'block', maxWidth: 200, maxHeight: 200, borderRadius: 6, marginBottom: 4 }} />
                      </a>
                    ))}
                    {m.body && <div style={{ whiteSpace: 'pre-wrap' }}>{m.body}</div>}
                    <div style={{ fontSize: 10, opacity: 0.7 }}><DateText value={m.createdAt} variant="datetime" /></div>
                  </div>
                </Flex>
              );
            })}
            {agentTyping && <Typography.Text type="secondary" italic style={{ fontSize: 12 }}>Arise Seller Support is typing...</Typography.Text>}
            <div ref={endRef} />
          </Flex>
          {ended && <Typography.Text type="secondary">This chat has ended. Sending a new message starts a new one.</Typography.Text>}
          <Flex vertical gap={6}>
            {photos.length > 0 && (
              <Flex gap={6} wrap>
                {photos.map((photo) => <Tag key={photo.key} closable onClose={() => setPhotos((current) => current.filter((item) => item.key !== photo.key))}>{photo.name}</Tag>)}
              </Flex>
            )}
            <Flex gap={8} align="end">
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={pickPhotos} />
              <Button icon={<PictureOutlined />} aria-label="Attach photo" loading={uploading} disabled={photos.length >= MAX_PHOTOS} onClick={() => fileRef.current?.click()} />
              <Input.TextArea
                value={draft}
                onChange={(e) => onDraft(e.target.value)}
                autoSize={{ minRows: 1, maxRows: 4 }}
                maxLength={2000}
                placeholder="Tell us what's going on..."
                onPressEnter={(e) => { if (!e.shiftKey) { e.preventDefault(); submit(); } }}
              />
              <Button type="primary" disabled={!canSend} loading={send.isPending} onClick={submit}>Send</Button>
            </Flex>
          </Flex>
        </Flex>
      </Card>
    </Flex>
  );
}
