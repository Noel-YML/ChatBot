import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types/index';
import './ChatbotComponent.css';

// ─── Markdown renderer ────────────────────────────────────────────────────────

/** Render inline markdown: **bold**, *italic*. */
function renderInline(text: string, keyPrefix: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={`${keyPrefix}-b${i}`}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={`${keyPrefix}-i${i}`}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

const HEADING_PATTERN = /^(#{1,3}) /;

/**
 * Convert a markdown string (as returned by the AI) into React nodes.
 * Handles: # ## ### headings, --- dividers, - / * bullet lists, **bold**, *italic*.
 */
function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  const nodes: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];
  let keyIdx = 0;

  const flushBullets = () => {
    if (bulletBuffer.length === 0) return;
    nodes.push(
      <ul key={`ul-${keyIdx++}`}>
        {bulletBuffer.map((item, i) => (
          <li key={i}>{renderInline(item, `li-${keyIdx}-${i}`)}</li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  for (const line of lines) {
    const trimmed = line.trimEnd();

    if (HEADING_PATTERN.test(trimmed)) {
      flushBullets();
      const level = trimmed.match(HEADING_PATTERN)?.[1].length ?? 1;
      const content = trimmed.replace(HEADING_PATTERN, '');
      const Tag = `h${level}` as 'h1' | 'h2' | 'h3';
      nodes.push(<Tag key={`h-${keyIdx++}`}>{renderInline(content, `h-${keyIdx}`)}</Tag>);
    } else if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      flushBullets();
      nodes.push(<hr key={`hr-${keyIdx++}`} />);
    } else if (/^[-*] /.test(trimmed)) {
      bulletBuffer.push(trimmed.slice(2));
    } else if (trimmed === '') {
      flushBullets();
    } else {
      flushBullets();
      nodes.push(
        <p key={`p-${keyIdx++}`}>{renderInline(trimmed, `p-${keyIdx}`)}</p>
      );
    }
  }
  flushBullets();
  return <>{nodes}</>;
}

interface ChatbotProps {
  onSendMessage: (message: string) => Promise<string>;
  isLoading?: boolean;
}

export const ChatbotComponent: React.FC<ChatbotProps> = ({ onSendMessage, isLoading = false }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hi there! 👋 I\'m your Data Assistant — here to help you understand your business data in plain, clear language.\n\nTo get started:\n• Drag any fields or measures from your Power BI model into this visual\'s "Data" field well\n• Then ask me anything in everyday language\n\nFor example:\n• "How are our sales performing this month?"\n• "Which region is doing best?"\n• "Summarise the key highlights from this data"\n\nI\'ll give you clear, readable summaries — not raw numbers or tables.',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setLoading(true);

    try {
      const response = await onSendMessage(inputValue);
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: any) {
      const detail: string =
        error instanceof Error ? error.message : String(error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Sorry, I encountered an error: ${detail}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="chatbot-container">
      <div className="chat-header">
        <h2>Data Assistant</h2>
      </div>
      <div className="chat-messages">
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.role}`}>
            <div className="message-content">
              <div className="message-body">{renderMarkdown(message.content)}</div>
              <span className="message-time">
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        {loading && (
          <div className="message assistant">
            <div className="message-content">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="chat-input-area">
        <textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Ask me something about your data..."
          disabled={loading}
          rows={3}
        />
        <button onClick={handleSendMessage} disabled={loading || !inputValue.trim()}>
          {loading ? 'Sending...' : 'Send'}
        </button>
      </div>
    </div>
  );
};