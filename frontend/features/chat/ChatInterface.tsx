"use client";

import React, { useState, useEffect, useRef } from "react";
import { ArrowUp, AlertCircle, X } from "lucide-react";
import { useChatStore, getActiveEmail, ChatMessage, Transaction } from "./chatStore";
import UserBubble from "./UserBubble";
import TransactionEditForm, { TransactionDraft } from "./TransactionEditForm";
import { fallbackLocalParser, ASK_AMOUNT_REPLY } from "@/lib/fallbackParser";
import { draftReason, type DraftReason, type ParseSource } from "@/lib/confidence";
import { categoryLabel, computeTotals, sanitizeDraft } from "@/lib/ledger";
import { filterByPeriod, localISODate } from "@/lib/period";
import { formatRupiah, formatShortDate, formatTypedAmount } from "@/lib/format";
import PanelLayout from "../workspace/PanelLayout";
import LembarHariIni from "../workspace/LembarHariIni";
import Amount from "../workspace/Amount";
import { isDemoAccount } from "@/lib/userStorage";

const timeStamp = () => new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

// Last money amount inside a template sentence ("Rp 240.000", "35k", "350rb")
const AMOUNT_IN_TEXT = /(?:rp\s?)?\d[\d.,]*\s?(?:ribu|rb|k|juta|jt)?\b/gi;

// Quick examples: a chip only fills the input, it never records anything
const TEMPLATE_SUGGESTIONS = [
  { label: "Penjualan", text: "Laku penjualan 12 porsi Rp 240.000" },
  { label: "Belanja Stok", text: "Kulakan beras premium & bumbu sayur pasar mikro Rp 180.000" },
  { label: "Operasional", text: "Biaya bayar tabung gas elpiji & token kassa Rp 50.000" },
  { label: "Pribadi", text: "Pengeluaran pribadi ambil kas toko buat jajan anak Rp 15.000" },
  { label: "Kerugian", text: "Rugi piring pecah & sisa masakan basi senilai 35k" },
  { label: "Untung Tambahan", text: "Dapat untung keuntungan tambahan kemitraan warung Rp 350.500" },
];

// Inline formatting inside assistant replies: **bold**, *italic* / _italic_, `code`
function formatInline(inlineText: string): React.ReactNode {
  if (!inlineText) return "";
  // Underscore italics only count at word boundaries, so names like GEMINI_API_KEY stay intact.
  const sections = inlineText.split(
    /(\*\*[^*\n]+?\*\*|\*(?!\s)[^*\n]+?(?<!\s)\*|(?<![A-Za-z0-9])_(?!\s)[^_\n]+?(?<!\s)_(?![A-Za-z0-9])|`[^`\n]+?`)/g
  );

  return sections.map((part, pIdx) => {
    // split() with one capture group puts the matched tokens at odd indices
    if (pIdx % 2 === 0) return part;
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={pIdx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if ((part.startsWith("*") && part.endsWith("*")) || (part.startsWith("_") && part.endsWith("_"))) {
      return (
        <em key={pIdx} className="font-semibold not-italic text-accent-catat-deep">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={pIdx} className="rounded bg-surface-sunk px-1 py-0.5 text-[0.95em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

// Lightweight block formatter for assistant replies: tables, lists, paragraphs
function renderMarkdown(text: string): React.ReactNode {
  if (!text) return "";
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  const cellsOf = (row: string) =>
    row
      .split("|")
      .map((c) => c.trim())
      .filter((c, idx, arr) => !((idx === 0 || idx === arr.length - 1) && c === ""));

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (line.trim().startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const headers = cellsOf(tableLines[0]);
      const startRow = tableLines.length > 1 && tableLines[1].includes("-") ? 2 : 1;
      const rows = tableLines.slice(startRow).map(cellsOf).filter((r) => r.length > 0);
      blocks.push(
        <div key={`table-${i}`} className="my-2 max-w-full overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead className="border-b border-line-strong">
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx} scope="col" className="px-2 py-1.5 text-left font-bold">
                    {formatInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r, rIdx) => (
                <tr key={rIdx}>
                  {r.map((cell, cIdx) => (
                    <td key={cIdx} className="px-2 py-1.5">
                      {formatInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      const items: string[] = [];
      while (i < lines.length && (lines[i].trim().startsWith("- ") || lines[i].trim().startsWith("* "))) {
        items.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-1.5 list-disc space-y-1 pl-5">
          {items.map((item, idx) => (
            <li key={idx}>{formatInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s/.test(line.trim())) {
      const items: string[] = [];
      while (i < lines.length) {
        const m = lines[i].trim().match(/^(\d+)\.\s(.*)/);
        if (!m) break;
        items.push(m[2]);
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-1.5 list-decimal space-y-1 pl-5">
          {items.map((item, idx) => (
            <li key={idx}>{formatInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    if (line.trim() !== "") {
      blocks.push(
        <p key={`p-${i}`} className="my-1">
          {formatInline(line)}
        </p>
      );
    } else {
      blocks.push(<div key={`sp-${i}`} className="h-1.5" />);
    }
    i++;
  }
  return blocks;
}

export default function ChatInterface() {
  const {
    user,
    transactions,
    targetLaba,
    targetIsSet,
    chatMessages: messages,
    chatPending: isTyping,
    addTransaction,
    buildTransaction,
    confirmDraft,
    deleteTransaction,
    restoreTransaction,
    updateTransaction,
    appendChatMessage,
    updateChatMessage,
    setChatPending,
    setTargetLaba,
  } = useChatStore();
  const [userInput, setUserInput] = useState("");
  const [errorBanner, setErrorBanner] = useState("");
  const [greetingTime] = useState(timeStamp);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);

  // Today's figures for the Lembar Hari Ini
  const today = localISODate();
  const todayTotals = computeTotals(filterByPeriod(transactions, "hari", today));

  // Welcome greeting is shown on every visit and never stored in the history
  const greeting: ChatMessage | null = user
    ? {
        id: "greeting",
        sender: "ai",
        text: `Halo pak/bu **${user.ownerName}**! Selamat datang kembali di workspace digital **${user.shopName}**.\n\nSilakan ketikkan pemasukan jualan atau pengeluaran operasional Anda di bawah ini menggunakan kalimat santai biasa. Saya akan membukukannya gratis secara otomatis!`,
        time: greetingTime,
      }
    : null;
  const visibleMessages = greeting ? [greeting, ...messages] : messages;

  // Keep the newest message (and its Ubah/Batalkan actions) in view
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const el = scrollAreaRef.current;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [messages, isTyping, targetIsSet]);

  // Records a parsed reply, or asks for the amount when none was found.
  // Low-confidence results (fallback parser, or an unusually large amount) become
  // a draft that only counts after Simpan. Drops the reply if the account changed
  // while the request was in flight.
  const recordReply = (
    ownerEmail: string,
    parsed: { deskripsi?: unknown; nominal?: unknown; tipe?: unknown; kategori?: unknown; tanggal?: unknown; reply?: unknown },
    source: ParseSource
  ) => {
    if (getActiveEmail() !== ownerEmail) return;
    const draft = sanitizeDraft(parsed);
    const reply = typeof parsed.reply === "string" && parsed.reply.trim() ? parsed.reply : "";
    if (draft.nominal > 0) {
      const tanggal =
        typeof parsed.tanggal === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.tanggal) ? parsed.tanggal : undefined;
      const reason = draftReason({ source, nominal: draft.nominal, tipe: draft.tipe, existing: transactions });
      if (reason) {
        const tx = buildTransaction(draft.deskripsi, draft.nominal, draft.tipe, draft.kategori, tanggal);
        appendChatMessage({
          sender: "ai",
          text: "Saya sudah baca catatan Anda, tapi belum disimpan. Cek dulu ya.",
          time: timeStamp(),
          tx,
          txStatus: "draft",
          draftReason: reason,
        });
      } else {
        const tx = addTransaction(draft.deskripsi, draft.nominal, draft.tipe, draft.kategori, tanggal);
        appendChatMessage({ sender: "ai", text: reply || "Transaksi berhasil dicatat.", time: timeStamp(), tx, txStatus: "recorded" });
      }
    } else {
      appendChatMessage({ sender: "ai", text: ASK_AMOUNT_REPLY, time: timeStamp() });
    }
  };

  const handleSubmit = async (textToSend: string) => {
    const textClean = textToSend.trim();
    const ownerEmail = getActiveEmail();
    if (!textClean || isTyping || !ownerEmail) return;

    setErrorBanner("");
    appendChatMessage({ sender: "user", text: textClean, time: timeStamp() });
    setUserInput("");
    setChatPending(true);

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: textClean, history: [], localDate: localISODate() }),
      });

      if (resp.status === 400) {
        const errBody = await resp.json().catch(() => null);
        const serverError =
          typeof errBody?.error === "string" && errBody.error.trim()
            ? errBody.error
            : "Pesan tidak valid.";
        setErrorBanner(serverError);
        setUserInput(textClean);
        return;
      }

      if (resp.status === 429) {
        const errBody = await resp.json().catch(() => null);
        const serverError =
          typeof errBody?.error === "string" && errBody.error.trim()
            ? errBody.error
            : "Terlalu banyak pesan dalam semenit. Tunggu sebentar lalu coba lagi.";
        setErrorBanner(serverError);
        recordReply(ownerEmail, fallbackLocalParser(textClean), "fallback");
        return;
      }

      if (!resp.ok) throw new Error("Gagal memperoleh respons dari server asisten.");
      const data = await resp.json();
      recordReply(ownerEmail, data, data?.source === "fallback" ? "fallback" : "ai");
    } catch (err) {
      // Handled: falls back to the same local parser the server uses
      console.warn("Chat API unreachable, using offline parser:", err);
      setErrorBanner("Sambungan asisten AI terputus. Menggunakan pemilahan offline otomatis.");
      recordReply(ownerEmail, fallbackLocalParser(textClean), "fallback");
    } finally {
      setChatPending(false);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  // Template chips only prefill the input and select the amount, never submit
  const applyTemplate = (text: string) => {
    setUserInput(text);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      const matches = [...text.matchAll(AMOUNT_IN_TEXT)].filter((m) => /\d/.test(m[0]));
      const last = matches[matches.length - 1];
      if (last && last.index !== undefined) {
        const value = last[0].trimEnd();
        el.setSelectionRange(last.index, last.index + value.length);
      } else {
        el.setSelectionRange(text.length, text.length);
      }
    });
  };

  const handleTargetSaved = (value: number) => {
    setTargetLaba(value);
    appendChatMessage({
      sender: "ai",
      time: timeStamp(),
      text:
        `Target harian **${formatRupiah(value)}** tersimpan. Angka ini jadi patokan Lembar Hari Ini di atas.\n\n` +
        "Sekarang ketik pemasukan atau pengeluaran seperti ngobrol biasa:\n" +
        "- Uang masuk: pakai kata **laku**, **terjual**, atau **dapat**. Contoh: *mie ayam laku 10 porsi 150 ribu kemarin*\n" +
        "- Uang keluar: pakai kata **beli**, **belanja**, **kulakan**, atau **bayar**. Contoh: *beli tabung gas elpiji jualan 22 ribu*\n" +
        "- Uang yang diambil untuk keperluan rumah juga dicatat sebagai **pribadi (prive)**, supaya tidak tercampur dengan untung.\n\n" +
        "Semua catatan tersimpan di perangkat ini.",
    });
  };

  const field = (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">Catat</h1>
      <LembarHariIni
        id="lembar-catat"
        label="Untung hari ini"
        untung={todayTotals.untungBersih}
        target={targetIsSet ? targetLaba : null}
        noTargetNote="Target harian belum diatur"
        note={isDemoAccount(user?.email) ? "Data contoh" : undefined}
      />
      {/* Desktop only: today's sum as one right-aligned column */}
      <dl className="hidden gap-2 border-t border-white/25 pt-5 text-base lg:grid lg:grid-cols-[1fr_auto]">
        <dt className="text-on-accent-muted">Uang masuk</dt>
        <dd className="text-right">
          <Amount value={todayTotals.kasMasuk} size="note" signed />
        </dd>
        <dt className="text-on-accent-muted">Uang keluar</dt>
        <dd className="text-right">
          <Amount value={-todayTotals.kasKeluar} size="note" />
        </dd>
        {(todayTotals.modalMasuk > 0 || todayTotals.prive > 0) && (
          <dd className="col-span-2 text-sm text-on-accent-muted">
            Suntikan modal dan uang pribadi (prive) tidak dihitung sebagai untung.
          </dd>
        )}
      </dl>
    </div>
  );

  return (
    <PanelLayout mode="panel" field={field} fieldLabel="Lembar hari ini">
      {errorBanner && (
        <div role="status" className="shrink-0 border-b border-line bg-surface-raised">
          <div className="mx-auto flex max-w-[680px] items-center gap-3 px-4 py-2 text-sm">
            <AlertCircle aria-hidden="true" className="h-5 w-5 shrink-0 text-expense" />
            <span className="flex-1">{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner("")}
              aria-label="Tutup pemberitahuan"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div ref={scrollAreaRef} className="min-h-0 flex-1 overflow-y-auto">
        <div role="log" aria-label="Obrolan catat" className="mx-auto flex max-w-[680px] flex-col gap-5 px-4 py-5 lg:px-6">
          {visibleMessages.map((m) =>
            m.sender === "user" ? (
              <div key={m.id} className="flex flex-col items-end gap-1">
                <UserBubble>{m.text}</UserBubble>
                <span className="text-xs text-ink-muted">{m.time}</span>
              </div>
            ) : (
              <div key={m.id} className="flex max-w-[92%] flex-col gap-2">
                <div className="text-base leading-relaxed text-ink">{renderMarkdown(m.text)}</div>
                {m.tx && (
                  <TxReceipt
                    message={m}
                    liveTx={transactions.find((t) => t.id === m.tx!.id) || null}
                    onCancelTx={(id) => {
                      deleteTransaction(id);
                      updateChatMessage(m.id, { txStatus: "cancelled" });
                    }}
                    onUndoCancel={(tx) => {
                      restoreTransaction(tx, 0);
                      updateChatMessage(m.id, { txStatus: "recorded" });
                    }}
                    onSaveEdit={(id, draft) => updateTransaction(id, draft)}
                    onConfirmDraft={(draft) => confirmDraft(m.id, draft)}
                    onDiscardDraft={() => updateChatMessage(m.id, { txStatus: "discarded" })}
                    onRestoreDraft={() => updateChatMessage(m.id, { txStatus: "draft" })}
                  />
                )}
                <span className="text-xs text-ink-muted">{m.time}</span>
              </div>
            )
          )}

          {user && !targetIsSet && <TargetQuestion initial={targetLaba} onSave={handleTargetSaved} />}

          {isTyping && <p className="text-base text-ink-muted">Sedang mencatat…</p>}
        </div>
      </div>

      {/* Composer: quick examples (prefill only) and the 16px input */}
      <div className="shrink-0 border-t border-line bg-surface">
        <div className="mx-auto flex max-w-[680px] flex-col gap-2 px-3 py-2.5 lg:px-6 lg:pb-5">
          <div role="group" aria-label="Contoh cepat" className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5 lg:mx-0 lg:flex-wrap lg:px-0">
            {TEMPLATE_SUGGESTIONS.map((sc) => (
              <button
                key={sc.label}
                type="button"
                onClick={() => applyTemplate(sc.text)}
                disabled={isTyping}
                className="h-10 shrink-0 whitespace-nowrap rounded-full border border-line-strong bg-surface-raised px-4 text-sm font-semibold text-ink hover:border-accent-catat hover:text-accent-catat disabled:opacity-50"
              >
                {sc.label}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit(userInput);
            }}
            className="flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              aria-label="Ketik transaksi"
              placeholder="Contoh: Laku katering 30 porsi dapet 450 ribu..."
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              maxLength={500}
              disabled={isTyping}
              enterKeyHint="send"
              autoComplete="off"
              className="h-12 min-w-0 flex-1 rounded-full border-[1.5px] border-line-strong bg-surface-raised px-5 text-base text-ink outline-none focus:border-accent-catat focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent-catat disabled:bg-surface-sunk"
            />
            <button
              type="submit"
              aria-label="Kirim"
              disabled={!userInput.trim() || isTyping}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent-catat text-on-accent hover:bg-accent-catat-deep disabled:bg-surface-sunk disabled:text-ink-muted"
            >
              <ArrowUp aria-hidden="true" className="h-5 w-5" strokeWidth={2.5} />
            </button>
          </form>
        </div>
      </div>
    </PanelLayout>
  );
}

// Conversational onboarding: the assistant asks for the daily target in the thread
function TargetQuestion({ initial, onSave }: { initial: number; onSave: (value: number) => void }) {
  const [digits, setDigits] = useState(String(initial));
  const [error, setError] = useState("");
  const inputId = "onboarding-target";

  return (
    <div className="flex max-w-[92%] flex-col gap-3">
      <p className="text-base leading-relaxed">
        Sebelum mulai: berapa <strong className="font-bold">target untung bersih harian</strong> warung Anda? Angka ini
        dipakai untuk menghitung apakah hari ini sudah tembus target.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const value = Number(digits);
          if (!Number.isFinite(value) || value <= 0) {
            setError("Isi target dalam rupiah, lebih dari Rp 0. Contoh: 350000");
            return;
          }
          onSave(value);
        }}
        className="flex flex-col gap-2 rounded-sheet bg-surface-raised p-4"
      >
        <label htmlFor={inputId} className="text-sm font-semibold text-ink-muted">
          Target untung harian (Rp)
        </label>
        <div className="flex gap-2">
          <input
            id={inputId}
            type="text"
            inputMode="numeric"
            value={formatTypedAmount(digits)}
            onChange={(e) => {
              setDigits(e.target.value.replace(/\D/g, ""));
              if (error) setError("");
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            className="amount h-12 min-w-0 flex-1 rounded-control border-[1.5px] border-line-strong bg-surface-raised px-4 text-amount-note text-ink outline-none focus:border-accent-catat"
          />
          <button
            type="submit"
            className="h-12 shrink-0 rounded-control bg-accent-catat px-4 text-base font-semibold text-on-accent hover:bg-accent-catat-deep"
          >
            Simpan target
          </button>
        </div>
        {error && (
          <p id={`${inputId}-error`} className="text-sm text-expense">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}

interface TxReceiptProps {
  message: ChatMessage;
  liveTx: Transaction | null;
  onCancelTx: (id: string) => void;
  onUndoCancel: (tx: Transaction) => void;
  onSaveEdit: (id: string, draft: TransactionDraft) => void;
  onConfirmDraft: (draft?: TransactionDraft) => void;
  onDiscardDraft: () => void;
  onRestoreDraft: () => void;
}

const DRAFT_REASON_COPY: Record<DraftReason, string> = {
  offline: "Hasil ini dibaca tanpa bantuan asisten, jadi bisa kurang tepat.",
  outlier: "Jumlahnya jauh lebih besar dari biasanya. Pastikan tidak salah ketik.",
};

// Receipt under an AI reply: what was recorded, with Ubah / Batalkan
function TxReceipt({ message, liveTx, onCancelTx, onUndoCancel, onSaveEdit, onConfirmDraft, onDiscardDraft, onRestoreDraft }: TxReceiptProps) {
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const editButtonRef = useRef<HTMLButtonElement | null>(null);
  const undoButtonRef = useRef<HTMLButtonElement | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);
  const focusAfterRef = useRef<"edit" | "undo" | "cancel" | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Keep the whole edit form (incl. Simpan) visible above the composer
  useEffect(() => {
    if (editing) cardRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [editing]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Restore keyboard focus to the control that replaces the one just pressed
  useEffect(() => {
    const target = focusAfterRef.current;
    focusAfterRef.current = null;
    if (target === "edit") editButtonRef.current?.focus();
    if (target === "undo") undoButtonRef.current?.focus();
    if (target === "cancel") cancelButtonRef.current?.focus();
  });

  const snapshot = message.tx!;
  const isDraft = message.txStatus === "draft";
  const discarded = message.txStatus === "discarded";
  const cancelled = message.txStatus === "cancelled";
  const shown = isDraft ? snapshot : liveTx || snapshot;
  const isIncome = shown.tipe === "pemasukan";
  const direction = isIncome ? "uang masuk" : "uang keluar";
  // An entry filed under another day does not move today's Lembar: say so on the receipt
  const otherDay = shown.tanggal !== localISODate();

  if (discarded) {
    return (
      <div className="flex flex-col gap-1 rounded-sheet bg-surface-raised px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold text-expense">Tidak disimpan, tidak masuk buku kas</span>
          <button
            type="button"
            onClick={onRestoreDraft}
            className="-mr-2 h-11 rounded-control px-3 text-base font-semibold text-accent-catat underline underline-offset-4 hover:bg-accent-catat-tint"
          >
            Urungkan
          </button>
        </div>
        <span className="text-base text-ink-muted line-through">
          {snapshot.deskripsi} · {formatRupiah(snapshot.nominal)}
        </span>
      </div>
    );
  }

  if (!isDraft && !cancelled && !liveTx) {
    return (
      <div className="rounded-sheet bg-surface-raised px-4 py-3 text-sm text-ink-muted">
        <span className="line-through">
          {snapshot.deskripsi} · {formatRupiah(snapshot.nominal)}
        </span>
        <span className="mt-0.5 block">Sudah dihapus dari buku kas.</span>
      </div>
    );
  }

  if (cancelled) {
    return (
      <div className="flex flex-col gap-1 rounded-sheet bg-surface-raised px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold text-expense">Dibatalkan, tidak masuk buku kas</span>
          <button
            ref={undoButtonRef}
            type="button"
            onClick={() => {
              focusAfterRef.current = "cancel";
              onUndoCancel(snapshot);
            }}
            className="-mr-2 h-11 rounded-control px-3 text-base font-semibold text-accent-catat underline underline-offset-4 hover:bg-accent-catat-tint"
          >
            Urungkan
          </button>
        </div>
        <span className="text-base text-ink-muted line-through">
          {snapshot.deskripsi} · {formatRupiah(snapshot.nominal)}
        </span>
      </div>
    );
  }

  return (
    <div ref={cardRef} className="rounded-sheet bg-surface-raised px-4 pb-2 pt-3">
      {editing ? (
        <div className="pb-2">
          <TransactionEditForm
            compact
            initial={{ deskripsi: shown.deskripsi, nominal: shown.nominal, tipe: shown.tipe, kategori: shown.kategori, tanggal: shown.tanggal }}
            onCancel={() => {
              focusAfterRef.current = "edit";
              setEditing(false);
            }}
            onSave={(draft) => {
              if (isDraft) onConfirmDraft(draft);
              else onSaveEdit(shown.id, draft);
              focusAfterRef.current = "edit";
              setEditing(false);
              setNotice(isDraft ? "Tersimpan di buku kas." : "Perubahan tersimpan.");
            }}
          />
        </div>
      ) : (
        <>
          {isDraft ? (
            <>
              <p className="text-sm font-bold text-ink">Belum disimpan, cek dulu</p>
              {message.draftReason && <p className="text-base text-ink-muted">{DRAFT_REASON_COPY[message.draftReason]}</p>}
            </>
          ) : (
            <p className="text-sm font-semibold text-ink-muted">Tercatat di buku kas</p>
          )}
          {otherDay && (
            <p className="text-sm font-bold text-ink">Masuk ke {formatShortDate(shown.tanggal)} (bukan hari ini)</p>
          )}
          <div className="mt-1 flex items-baseline justify-between gap-3">
            <span className={`text-sm font-bold ${isIncome ? "text-income" : "text-expense"}`}>
              {categoryLabel(shown.kategori)} · {direction}
            </span>
            <Amount
              value={isIncome ? shown.nominal : -shown.nominal}
              size="row"
              signed
              className={isIncome ? "text-income" : "text-expense"}
            />
          </div>
          <p className="mt-0.5 text-base text-ink">{shown.deskripsi}</p>
          <div className="mt-1 flex items-center gap-1 border-t border-line pt-1">
            <span role="status" className="mr-auto text-sm font-semibold text-income">
              {notice}
            </span>
            {isDraft && (
              <button
                type="button"
                onClick={() => onConfirmDraft()}
                className="h-11 rounded-control bg-accent-catat px-4 text-base font-semibold text-on-accent hover:bg-accent-catat-deep"
              >
                Simpan
              </button>
            )}
            <button
              ref={editButtonRef}
              type="button"
              onClick={() => setEditing(true)}
              className="h-11 rounded-control px-3 text-base font-semibold text-accent-catat hover:bg-accent-catat-tint"
            >
              Ubah
            </button>
            <button
              ref={cancelButtonRef}
              type="button"
              onClick={() => {
                if (isDraft) {
                  onDiscardDraft();
                  return;
                }
                focusAfterRef.current = "undo";
                onCancelTx(shown.id);
              }}
              className="-mr-2 h-11 rounded-control px-3 text-base font-semibold text-expense hover:bg-expense-tint"
            >
              {isDraft ? "Buang" : "Batalkan"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
