import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, Send, X, Bot, CheckCircle2, AlertCircle, 
  Trash2, HelpCircle, MessageSquare, AlertTriangle, Loader2,
  Image, Mic, Paperclip, FileAudio, FileImage, Square
} from 'lucide-react';
import { Transaction } from '../types';
import { formatCOP } from '../data';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  status?: 'success' | 'error';
  expenseRegistered?: {
    amount: number;
    description: string;
    category: string;
    date: string;
  };
}

interface AssistantDrawerProps {
  currentBudget: number;
  userName?: string;
  onRegisterExpense: (newTxData: Omit<Transaction, 'id'>) => Promise<void>;
  isOpen: boolean;
  onClose: () => void;
}

export default function AssistantDrawer({
  currentBudget,
  userName = 'Usuario',
  onRegisterExpense,
  isOpen,
  onClose
}: AssistantDrawerProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `¡Hola, ${userName}! Soy tu asistente financiero inteligente de OnePay. 🌟 Puedo ayudarte a registrar tus gastos e ingresos de forma automática.\n\nPrueba escribiendo un gasto, o usa los botones de abajo para **subir una foto de tu ticket, recibo o captura**, o **grabar una nota de voz**.`,
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // File and Voice Recording state
  const [attachedFile, setAttachedFile] = useState<{ name: string; mimeType: string; data: string } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const recordingIntervalRef = useRef<any>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(scrollToBottom, 100);
    }
  }, [messages, isOpen]);

  // Audio recording timer
  useEffect(() => {
    if (isRecording) {
      setRecordingDuration(0);
      recordingIntervalRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, [isRecording]);

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Data = (reader.result as string).split(',')[1];
      setAttachedFile({
        name: file.name,
        mimeType: file.type,
        data: base64Data
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAudioFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Data = (reader.result as string).split(',')[1];
      setAttachedFile({
        name: file.name,
        mimeType: file.type,
        data: base64Data
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioStreamRef.current = stream;

        let mimeType = 'audio/webm';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'audio/ogg';
        }
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'audio/mp4';
        }
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = ''; // standard/default
        }

        const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
        mediaRecorderRef.current = recorder;
        const chunks: Blob[] = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          const reader = new FileReader();
          reader.onloadend = () => {
            const base64Data = (reader.result as string).split(',')[1];
            setAttachedFile({
              name: `Nota de voz (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}).webm`,
              mimeType: recorder.mimeType || 'audio/webm',
              data: base64Data
            });
          };
          reader.readAsDataURL(blob);
        };

        recorder.start();
        setIsRecording(true);
      } catch (err) {
        console.error("No se pudo iniciar la grabación de audio:", err);
        alert("No se pudo acceder al micrófono. Por favor habilita los permisos de micrófono para poder grabar notas de voz.");
      }
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !attachedFile) || isLoading) return;

    const userText = input.trim();
    const fileToSend = attachedFile;

    setInput('');
    setAttachedFile(null);
    setErrorMessage(null);

    // 1. Add user message
    let displayContent = userText;
    if (fileToSend) {
      const isImg = fileToSend.mimeType.startsWith('image/');
      const fileIcon = isImg ? '📷 Imagen' : '🎙️ Nota de voz';
      displayContent = userText 
        ? `${fileIcon}: ${fileToSend.name}\n${userText}` 
        : `${fileIcon}: ${fileToSend.name}`;
    }

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: displayContent,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      // Get conversation history to send to server (limit to last 10 messages for token efficiency)
      const historyToSend = messages
        .slice(-10)
        .map((msg) => ({
          role: msg.role,
          content: msg.content
        }));

      // Send to server
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userText,
          history: historyToSend,
          currentBudget,
          currentDate: new Date().toISOString().split('T')[0],
          userName: userName,
          file: fileToSend
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const status = response.status;
        const msg = errorData.error?.message || 'Error de comunicación con el servicio de IA.';

        // Map requirements specific error codes
        if (status === 503) {
          throw new Error('El asistente está muy solicitado en este momento. Por favor, intenta de nuevo en un minuto.');
        } else if (status === 429) {
          throw new Error('He alcanzado mi límite de mensajes por ahora. Intenta de nuevo más tarde.');
        } else {
          throw new Error(`Error técnico de la API (${status}): ${msg}`);
        }
      }

      const data = await response.json();

      let assistantMessageContent = data.text;
      let registeredExpenseData = undefined;
      let status: 'success' | 'error' | undefined = undefined;

      // 2. Handle potential function call to register expense
      if (data.functionCalls && data.functionCalls.length > 0) {
        const call = data.functionCalls[0];
        if (call.name === 'registerExpense') {
          const { amount, date, description, category } = call.args;
          
          try {
            // Trigger actual app transaction insertion
            await onRegisterExpense({
              amount: Number(amount),
              date: date || new Date().toISOString().split('T')[0],
              description: description || 'Gasto registrado vía asistente',
              category: category || 'Entretenimiento y ocio',
              type: 'expense'
            });

            status = 'success';
            registeredExpenseData = {
              amount: Number(amount),
              description: description || 'Gasto registrado vía asistente',
              category: category || 'Entretenimiento y ocio',
              date: date || new Date().toISOString().split('T')[0]
            };

            // Enhance assistant text to emphasize the registration was successful
            assistantMessageContent = assistantMessageContent || `He registrado con éxito tu gasto de ${formatCOP(amount)} en la categoría ${category}.`;
          } catch (regError: any) {
            console.error("Error committing assistant registration:", regError);
            status = 'error';
            assistantMessageContent = `Disculpa, pude entender el gasto de ${formatCOP(amount)} pero ocurrió un error al guardarlo en el sistema: ${regError.message || regError}`;
          }
        }
      }

      // Add assistant's response to the list
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: assistantMessageContent || 'Entendido. Procesé tu solicitud.',
        timestamp: new Date(),
        status,
        expenseRegistered: registeredExpenseData
      };

      setMessages((prev) => [...prev, assistantMessage]);

    } catch (err: any) {
      console.error("Assistant API call failed:", err);
      setErrorMessage(err.message || 'Error inesperado al conectar con el asistente.');
      
      // Also inject an error message block in the chat
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: err.message || 'Error inesperado al conectar con el asistente de IA.',
          timestamp: new Date(),
          status: 'error'
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm('¿Deseas vaciar el historial de chat con el asistente?')) {
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: '¡Historial limpio! Dime qué deseas registrar hoy. 📊',
          timestamp: new Date()
        }
      ]);
      setErrorMessage(null);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40 cursor-pointer"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 24, stiffness: 220 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:max-w-md bg-[#0a0d16] border-l border-[#1d2438] shadow-2xl flex flex-col z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="p-5 border-b border-[#141b2d] bg-[#111625]/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-1.5">
                    Asistente Financiero
                    <span className="text-[10px] bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 font-mono px-1.5 py-0.5 rounded-md uppercase">IA</span>
                  </h3>
                  <p className="text-[11px] text-slate-400">OnePay AI • Pesos Colombianos</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={handleClearHistory}
                  title="Limpiar chat"
                  className="p-2 text-slate-400 hover:text-red-400 bg-slate-900 hover:bg-slate-800 rounded-lg border border-slate-850 cursor-pointer transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onClose}
                  className="p-2 text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 rounded-lg border border-slate-850 cursor-pointer transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Quick tips bar */}
            <div className="bg-[#0f1424] border-b border-[#1a2135] px-5 py-2.5 flex items-center justify-between">
              <span className="text-[11px] text-slate-400 flex items-center gap-1.5 font-mono">
                <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
                Presupuesto actual:
              </span>
              <span className="text-[11px] text-indigo-300 font-bold font-mono">
                {formatCOP(currentBudget)} COP
              </span>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar bg-[#080b12]">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 max-w-[85%] ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                  >
                    {!isUser && (
                      <div className="w-7 h-7 rounded-lg bg-[#111625] border border-[#1d2438] flex items-center justify-center flex-shrink-0 text-indigo-400">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div
                        className={`p-3.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed ${
                          isUser
                            ? 'bg-indigo-600 text-white rounded-tr-none shadow-md'
                            : 'bg-[#111625]/90 border border-[#1d2438] text-slate-200 rounded-tl-none'
                        }`}
                      >
                        {msg.content}

                        {/* Successfully registered expense block inside chat */}
                        {msg.expenseRegistered && (
                          <motion.div 
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-3 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-start gap-2.5 text-emerald-300 text-[12px]"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5 animate-bounce" />
                            <div className="space-y-1 w-full">
                              <span className="font-bold text-emerald-400 block font-mono text-[11px] uppercase tracking-wider">¡Gasto Registrado!</span>
                              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-slate-300 font-mono text-[11px]">
                                <div>Monto:</div>
                                <div className="text-white font-bold">{formatCOP(msg.expenseRegistered.amount)} COP</div>
                                <div>Detalle:</div>
                                <div className="text-white truncate">{msg.expenseRegistered.description}</div>
                                <div>Categoría:</div>
                                <div className="text-white">{msg.expenseRegistered.category}</div>
                                <div>Fecha:</div>
                                <div className="text-white">{msg.expenseRegistered.date}</div>
                              </div>
                            </div>
                          </motion.div>
                        )}

                        {/* Error notice block if call failed */}
                        {msg.status === 'error' && (
                          <div className="mt-3 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2.5 text-rose-300 text-xs">
                            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                            <span>Error en la transacción</span>
                          </div>
                        )}
                      </div>

                      <span className="text-[10px] text-slate-500 font-mono block px-1">
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Loader: typing state indicator */}
              {isLoading && (
                <div className="flex gap-3 max-w-[85%] mr-auto items-end">
                  <div className="w-7 h-7 rounded-lg bg-[#111625] border border-[#1d2438] flex items-center justify-center flex-shrink-0 text-indigo-400">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-[#111625]/90 border border-[#1d2438] px-4 py-3 rounded-2xl rounded-tl-none">
                    <div className="flex items-center gap-1.5 py-1">
                      <span className="text-[11px] text-indigo-300 font-medium font-mono animate-pulse mr-1">Consultando modelos en cascada...</span>
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" />
                    </div>
                  </div>
                </div>
              )}

              {/* General Technical Error Banner */}
              {errorMessage && (
                <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl text-xs text-red-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold mb-1">Error de Conexión</p>
                    <p className="leading-relaxed">{errorMessage}</p>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Attachment Previews */}
            {(attachedFile || isRecording) && (
              <div className="px-4 pt-3 pb-1 border-t border-[#141b2d] bg-[#0c101b] flex flex-wrap gap-2">
                {isRecording ? (
                  <div className="w-full flex items-center justify-between bg-red-500/10 border border-red-500/30 p-2.5 rounded-xl">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
                      <span className="text-xs text-red-400 font-mono font-bold uppercase">Grabando Nota de Voz...</span>
                      <span className="text-xs text-slate-300 font-mono">{formatDuration(recordingDuration)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={toggleRecording}
                      className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors"
                    >
                      Detener
                    </button>
                  </div>
                ) : attachedFile ? (
                  <div className="flex items-center gap-2 bg-[#171e30] border border-[#242f4c] p-2 rounded-xl text-xs max-w-full relative">
                    {attachedFile.mimeType.startsWith('image/') ? (
                      <FileImage className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                    ) : (
                      <FileAudio className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                    )}
                    <span className="text-slate-200 truncate font-mono text-[11px] max-w-[180px]">{attachedFile.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachedFile(null)}
                      className="p-1 text-slate-400 hover:text-red-400 cursor-pointer transition-colors ml-1"
                      title="Eliminar adjunto"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : null}
              </div>
            )}

            {/* Input Form with Multi-media Controls */}
            <div className="border-t border-[#141b2d] bg-[#111625]/30 flex flex-col">
              {/* File Input Triggers */}
              <div className="px-4 pt-3 pb-1 flex gap-2 items-center flex-wrap">
                <button
                  type="button"
                  disabled={isLoading || isRecording}
                  onClick={() => imageInputRef.current?.click()}
                  title="Subir imagen de ticket/captura"
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-slate-300 hover:text-white rounded-lg border border-slate-800 text-[11px] cursor-pointer transition-all"
                >
                  <Image className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Subir Ticket/Imagen</span>
                </button>
                
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={toggleRecording}
                  title={isRecording ? "Detener grabación" : "Grabar nota de voz"}
                  className={`flex items-center gap-1.5 px-3 py-1.5 disabled:opacity-40 rounded-lg text-[11px] cursor-pointer transition-all border ${
                    isRecording 
                      ? 'bg-red-500/10 border-red-500 text-red-400 font-bold animate-pulse' 
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Mic className={`w-3.5 h-3.5 ${isRecording ? 'text-red-500' : 'text-indigo-400'}`} />
                  <span>{isRecording ? "Detener" : "Grabar Audio"}</span>
                </button>

                <button
                  type="button"
                  disabled={isLoading || isRecording}
                  onClick={() => audioInputRef.current?.click()}
                  title="Subir archivo de audio"
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-slate-300 hover:text-white rounded-lg border border-slate-800 text-[11px] cursor-pointer transition-all"
                >
                  <Paperclip className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Subir Audio</span>
                </button>
              </div>

              {/* Hidden standard file inputs */}
              <input
                type="file"
                ref={imageInputRef}
                onChange={handleImageChange}
                accept="image/*"
                className="hidden"
              />
              <input
                type="file"
                ref={audioInputRef}
                onChange={handleAudioFileChange}
                accept="audio/*"
                className="hidden"
              />

              <form onSubmit={handleSendMessage} className="p-4 flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={isLoading || isRecording}
                  placeholder={attachedFile ? "Escribe un comentario opcional..." : "Escribe un gasto o adjunta archivos..."}
                  className="flex-1 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-3 text-xs sm:text-[13px] text-white placeholder-slate-500 outline-none transition-all disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={(!input.trim() && !attachedFile) || isLoading || isRecording}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl p-3 flex items-center justify-center transition-all disabled:opacity-40 disabled:hover:bg-indigo-600 shadow-lg shadow-indigo-600/10 cursor-pointer border border-indigo-400/10"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <Send className="w-4 h-4 text-white" />
                  )}
                </button>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
