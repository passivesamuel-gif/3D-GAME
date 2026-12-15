import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MessageSquare, ShieldAlert, Smartphone, Target, X } from 'lucide-react';
import { ArenaController } from '../arena/WrestlingArenaScene';
import { StorySnapshot } from '../story/StoryManager';

interface PhoneModalProps {
  open: boolean;
  controller: ArenaController | null;
  storySnap: StorySnapshot | null;
  onClose: () => void;
}

export function PhoneModal({ open, controller, storySnap, onClose }: PhoneModalProps) {
  const [tab, setTab] = useState<'messages' | 'missions'>('messages');
  const [selectedMsgId, setSelectedMsgId] = useState<string | null>(null);

  if (!open || !storySnap) return null;

  const activeMsg =
    storySnap.phoneMessages.find((m) => m.id === selectedMsgId) ?? storySnap.phoneMessages[0] ?? null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl rounded-lg border border-slate-700 bg-[#080d12] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider">APEX Superstar Phone</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('messages')}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                tab === 'messages' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-300'
              }`}
            >
              Messages ({storySnap.unreadPhoneCount} New)
            </button>
            <button
              type="button"
              onClick={() => setTab('missions')}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                tab === 'missions' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-300'
              }`}
            >
              Missions ({storySnap.missions.filter((m) => !m.completed && !m.failed).length})
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto flex-1">
          {tab === 'messages' ? (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <div className="md:col-span-2 space-y-1.5">
                {storySnap.phoneMessages.map((msg) => {
                  const selected = activeMsg?.id === msg.id;
                  return (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => {
                        setSelectedMsgId(msg.id);
                        if (!msg.read) controller?.story.markPhoneMessageRead(msg.id);
                      }}
                      className={`w-full p-2.5 rounded border text-left cursor-pointer ${
                        selected
                          ? 'border-emerald-400 bg-emerald-500/10'
                          : 'border-slate-800 bg-slate-900 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider">
                        <span
                          className={
                            msg.category === 'threat'
                              ? 'text-rose-400 font-bold'
                              : msg.category === 'secret'
                                ? 'text-amber-300 font-bold'
                                : 'text-emerald-400 font-bold'
                          }
                        >
                          {msg.category.replace('_', ' ')}
                        </span>
                        {!msg.read && <span className="text-sky-400 font-bold">UNREAD</span>}
                      </div>
                      <div className="text-xs font-bold text-white mt-0.5 truncate">{msg.senderName}</div>
                      <div className="text-[11px] text-slate-400 truncate">{msg.subject}</div>
                    </button>
                  );
                })}
              </div>

              <div className="md:col-span-3 rounded border border-slate-800 bg-slate-900/70 p-4 flex flex-col justify-between space-y-3">
                {activeMsg ? (
                  <>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
                            Week {activeMsg.week} · {activeMsg.senderName}
                          </div>
                          <div className="text-sm font-bold text-white">{activeMsg.subject}</div>
                        </div>
                        {activeMsg.category === 'threat' ? (
                          <ShieldAlert className="w-4 h-4 text-rose-400" />
                        ) : (
                          <Mail className="w-4 h-4 text-sky-400" />
                        )}
                      </div>
                      <p className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">
                        {activeMsg.body}
                      </p>
                    </div>

                    {activeMsg.replyOptions && !activeMsg.replied && (
                      <div className="space-y-1.5 border-t border-slate-800 pt-3">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                          Reply Directly
                        </div>
                        {activeMsg.replyOptions.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => controller?.story.replyToPhoneMessage(activeMsg.id, opt.id)}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded border border-slate-700 bg-slate-950 hover:border-emerald-400 text-left text-xs font-medium text-white cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>{opt.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-xs text-slate-400">No messages received yet.</div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {storySnap.missions.map((m) => (
                <div
                  key={m.id}
                  className={`rounded border p-3.5 space-y-2 ${
                    m.completed
                      ? 'border-emerald-500/40 bg-emerald-950/20'
                      : m.failed
                        ? 'border-rose-500/40 bg-rose-950/20'
                        : 'border-slate-800 bg-slate-900/90'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-sm font-bold text-white">{m.title}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] uppercase font-bold">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {m.category}
                      </span>
                      {m.expiresAtWeek && !m.completed && !m.failed && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950 text-amber-300 tabular-nums">
                          <Clock className="w-3 h-3" /> Due Week {m.expiresAtWeek}
                        </span>
                      )}
                      {m.completed && (
                        <span className="flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                        </span>
                      )}
                      {m.failed && <span className="text-rose-400">Expired</span>}
                    </div>
                  </div>
                  <p className="text-xs text-slate-300">{m.description}</p>
                  <div className="space-y-1 pt-1">
                    {m.stages.map((st, idx) => {
                      const done = m.completed || idx < m.currentStage;
                      const current = !m.completed && !m.failed && idx === m.currentStage;
                      return (
                        <div
                          key={st}
                          className={`text-[11px] flex items-center gap-2 ${
                            done ? 'text-emerald-400 line-through' : current ? 'text-white font-semibold' : 'text-slate-500'
                          }`}
                        >
                          <span className="tabular-nums">{idx + 1}.</span>
                          <span>{st}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-[10px] text-amber-300 pt-1">Reward: {m.rewardText}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
