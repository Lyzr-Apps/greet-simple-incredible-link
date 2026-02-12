'use client'

import { useState, useEffect, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Loader2 } from 'lucide-react'
import { FaHandSparkles, FaClock, FaCalendarAlt, FaUser, FaRobot } from 'react-icons/fa'

// Theme configuration with Heritage Premium colors
const THEME_VARS = {
  '--background': '35 29% 95%',
  '--foreground': '30 22% 14%',
  '--card': '35 29% 92%',
  '--card-foreground': '30 22% 14%',
  '--primary': '27 61% 26%',
  '--primary-foreground': '35 29% 98%',
  '--secondary': '35 20% 88%',
  '--secondary-foreground': '30 22% 18%',
  '--accent': '43 75% 38%',
  '--accent-foreground': '35 29% 98%',
  '--muted': '35 15% 85%',
  '--muted-foreground': '30 20% 45%',
  '--border': '27 61% 26%',
  '--input': '35 15% 75%',
  '--ring': '27 61% 26%',
} as React.CSSProperties

// Agent configuration
const GREETING_AGENT_ID = '698dddf118710d9bfc49ab8d'

// TypeScript interfaces based on response schema
interface GreetingResult {
  greeting: string
  timeOfDay: string
  timestamp: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'agent'
  content: string
  timeOfDay?: string
  timestamp?: string
  isGreeting?: boolean
}

function formatTime(isoString: string): string {
  try {
    const date = new Date(isoString)
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  } catch {
    return ''
  }
}

function formatDate(isoString: string): string {
  try {
    const date = new Date(isoString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  } catch {
    return ''
  }
}

function getTimeOfDayIcon(timeOfDay: string) {
  const tod = timeOfDay?.toLowerCase() ?? ''
  if (tod.includes('morning')) return '🌅'
  if (tod.includes('afternoon')) return '☀️'
  if (tod.includes('evening')) return '🌆'
  if (tod.includes('night')) return '🌙'
  return '👋'
}

export default function Home() {
  const [userName, setUserName] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputMessage, setInputMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [useSampleData, setUseSampleData] = useState(false)
  const [hasInitialGreeting, setHasInitialGreeting] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // Auto-focus input on load
  useEffect(() => {
    if (inputRef.current && !hasInitialGreeting) {
      inputRef.current.focus()
    }
  }, [hasInitialGreeting])

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Sample data effect
  useEffect(() => {
    if (useSampleData && messages.length === 0) {
      const sampleMessages: ChatMessage[] = [
        {
          id: '1',
          role: 'user',
          content: 'Hello, my name is Alex',
        },
        {
          id: '2',
          role: 'agent',
          content: 'Good morning, Alex! It\'s wonderful to meet you. I hope you\'re having a fantastic start to your day!',
          timeOfDay: 'morning',
          timestamp: new Date().toISOString(),
          isGreeting: true,
        },
        {
          id: '3',
          role: 'user',
          content: 'How are you today?',
        },
        {
          id: '4',
          role: 'agent',
          content: 'I\'m doing great, thank you for asking! I\'m here to brighten your morning with warm greetings and friendly conversation.',
          timeOfDay: 'morning',
          timestamp: new Date().toISOString(),
        },
        {
          id: '5',
          role: 'user',
          content: 'Tell me something interesting',
        },
        {
          id: '6',
          role: 'agent',
          content: 'Did you know that a simple greeting can make someone\'s entire day better? Studies show that warm, personalized greetings increase happiness and create positive connections!',
          timeOfDay: 'morning',
          timestamp: new Date().toISOString(),
        },
      ]
      setMessages(sampleMessages)
      setUserName('Alex')
      setHasInitialGreeting(true)
    } else if (!useSampleData && messages.length > 0 && messages[0]?.id === '1') {
      // Clear sample data when toggle is turned off
      setMessages([])
      setUserName('')
      setHasInitialGreeting(false)
    }
  }, [useSampleData, messages.length])

  const handleGetGreeting = async () => {
    if (!userName.trim() && !useSampleData) {
      setError('Please enter your name')
      return
    }

    const name = userName.trim()
    setLoading(true)
    setError(null)
    setActiveAgentId(GREETING_AGENT_ID)

    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: `Hello, my name is ${name}`,
    }
    setMessages((prev) => [...prev, userMessage])

    try {
      const result = await callAIAgent(`My name is ${name}. Please greet me.`, GREETING_AGENT_ID)

      if (result.success) {
        const greetingData = result.response?.result as GreetingResult | undefined
        const greeting = greetingData?.greeting ?? ''
        const timeOfDay = greetingData?.timeOfDay ?? ''
        const timestamp = greetingData?.timestamp ?? new Date().toISOString()

        const agentMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: greeting,
          timeOfDay: timeOfDay,
          timestamp: timestamp,
          isGreeting: true,
        }
        setMessages((prev) => [...prev, agentMessage])
        setHasInitialGreeting(true)
        setUserName('')
      } else {
        setError(result.error ?? 'Failed to get greeting')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return

    const message = inputMessage.trim()
    setInputMessage('')
    setLoading(true)
    setError(null)
    setActiveAgentId(GREETING_AGENT_ID)

    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: message,
    }
    setMessages((prev) => [...prev, userMessage])

    try {
      const result = await callAIAgent(message, GREETING_AGENT_ID)

      if (result.success) {
        const greetingData = result.response?.result as GreetingResult | undefined
        const greeting = greetingData?.greeting ?? ''
        const timeOfDay = greetingData?.timeOfDay ?? ''
        const timestamp = greetingData?.timestamp ?? new Date().toISOString()

        const agentMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: greeting,
          timeOfDay: timeOfDay,
          timestamp: timestamp,
        }
        setMessages((prev) => [...prev, agentMessage])
      } else {
        setError(result.error ?? 'Failed to send message')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (hasInitialGreeting) {
        handleSendMessage()
      } else {
        handleGetGreeting()
      }
    }
  }

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
              <FaHandSparkles className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-serif font-bold text-foreground tracking-wide">GreetBot</h1>
              <p className="text-sm text-muted-foreground">Your friendly greeting companion</p>
            </div>
          </div>

          {/* Sample Data Toggle */}
          <div className="flex items-center gap-2">
            <label htmlFor="sample-toggle" className="text-sm font-medium text-foreground cursor-pointer">
              Sample Data
            </label>
            <button
              id="sample-toggle"
              role="switch"
              aria-checked={useSampleData}
              onClick={() => setUseSampleData(!useSampleData)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                useSampleData ? 'bg-primary' : 'bg-muted'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  useSampleData ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-6 py-8 max-w-5xl w-full mx-auto">
        <div className="h-full flex flex-col gap-6">
          {/* Welcome Card - Show when no messages */}
          {messages.length === 0 && !useSampleData && (
            <Card className="border-2 border-border shadow-lg bg-card">
              <CardHeader className="text-center space-y-2">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <FaHandSparkles className="w-10 h-10 text-primary" />
                </div>
                <CardTitle className="text-3xl font-serif text-foreground">Welcome to GreetBot!</CardTitle>
                <CardDescription className="text-base text-muted-foreground max-w-md mx-auto leading-relaxed">
                  I'm here to brighten your day with warm, personalized greetings. Just tell me your name, and I'll create a special greeting just for you based on the time of day.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-4 pb-8">
                <div className="w-full max-w-md space-y-3">
                  <Input
                    ref={inputRef}
                    type="text"
                    placeholder="Enter your name..."
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="h-12 text-base bg-background border-2 border-input focus:border-primary focus:ring-primary"
                    disabled={loading}
                  />
                  <Button
                    onClick={handleGetGreeting}
                    disabled={loading || !userName.trim()}
                    className="w-full h-12 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Getting Greeting...
                      </>
                    ) : (
                      <>
                        <FaHandSparkles className="w-5 h-5 mr-2" />
                        Get Greeting
                      </>
                    )}
                  </Button>
                </div>

                {error && (
                  <div className="w-full max-w-md p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-600">{error}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Chat Interface - Show when messages exist */}
          {messages.length > 0 && (
            <div className="flex-1 flex flex-col gap-4 min-h-0">
              {/* Messages Area */}
              <Card className="flex-1 border-2 border-border shadow-lg bg-card flex flex-col min-h-0">
                <CardHeader className="border-b border-border pb-4">
                  <CardTitle className="text-xl font-serif text-foreground">Conversation</CardTitle>
                </CardHeader>
                <ScrollArea className="flex-1 px-6 py-4">
                  <div className="space-y-4">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-500`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-5 py-3 ${
                            msg.role === 'user'
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-secondary text-secondary-foreground border-2 border-border'
                          }`}
                        >
                          {/* Message Header for Agent */}
                          {msg.role === 'agent' && (
                            <div className="flex items-center gap-2 mb-2 pb-2 border-b border-border/50">
                              <FaRobot className="w-4 h-4 text-primary" />
                              <span className="text-xs font-semibold text-muted-foreground">GreetBot</span>
                              {msg.timeOfDay && (
                                <Badge variant="secondary" className="text-xs ml-auto bg-accent/20 text-accent-foreground border-accent/30">
                                  <FaClock className="w-3 h-3 mr-1" />
                                  {msg.timeOfDay}
                                </Badge>
                              )}
                            </div>
                          )}

                          {/* Message Content */}
                          <p className={`text-base leading-relaxed ${msg.role === 'user' ? 'font-sans' : 'font-serif'}`}>
                            {msg.content}
                          </p>

                          {/* Timestamp */}
                          {msg.timestamp && (
                            <div className="flex items-center gap-2 mt-2 pt-2 border-t border-border/30">
                              <FaCalendarAlt className="w-3 h-3 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">
                                {formatDate(msg.timestamp)} at {formatTime(msg.timestamp)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Loading indicator */}
                    {loading && (
                      <div className="flex justify-start animate-in fade-in slide-in-from-bottom-2 duration-500">
                        <div className="max-w-[80%] rounded-2xl px-5 py-3 bg-secondary text-secondary-foreground border-2 border-border">
                          <div className="flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin text-primary" />
                            <span className="text-sm text-muted-foreground">GreetBot is typing...</span>
                          </div>
                        </div>
                      </div>
                    )}

                    <div ref={chatEndRef} />
                  </div>
                </ScrollArea>
              </Card>

              {/* Input Area */}
              <Card className="border-2 border-border shadow-lg bg-card">
                <CardContent className="p-4">
                  <div className="flex gap-3">
                    <Input
                      type="text"
                      placeholder="Type your message..."
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      className="flex-1 h-12 text-base bg-background border-2 border-input focus:border-primary focus:ring-primary"
                      disabled={loading}
                    />
                    <Button
                      onClick={handleSendMessage}
                      disabled={loading || !inputMessage.trim()}
                      className="h-12 px-6 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        'Send'
                      )}
                    </Button>
                  </div>

                  {error && (
                    <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-600">{error}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>

      {/* Footer - Agent Status */}
      <footer className="border-t border-border bg-card px-6 py-4 mt-auto">
        <div className="max-w-5xl mx-auto">
          <Card className="bg-secondary/50 border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${activeAgentId === GREETING_AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground'}`} />
                  <div>
                    <p className="text-sm font-semibold text-foreground">Greeting Agent</p>
                    <p className="text-xs text-muted-foreground">Generates warm, personalized greetings based on time of day</p>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs border-primary/30 text-primary">
                  {activeAgentId === GREETING_AGENT_ID ? 'Active' : 'Ready'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </footer>
    </div>
  )
}
