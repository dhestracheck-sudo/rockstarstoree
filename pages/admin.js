import Head from 'next/head';
import PageScripts from '../components/PageScripts';
import { Oswald } from "next/font/google";
import { adminMarkup, adminStyles } from '../content/adminLatest';

const oswald = Oswald({
  weight: ["600", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-oswald",
});

const pageScripts = [
  '/site-scripts/admin-01.js?v=admin-hd-thumb-20261128',
  '/site-scripts/admin-02.js?v=admin-desc-paper-20261127',
];

const productEditorStyles = `
  /* ===== Header & Workspace Bar Terpadu ===== */
  .admin-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding: 12px 16px;
    background: linear-gradient(120deg, rgba(20, 34, 65, 0.96), rgba(12, 20, 38, 0.94));
    border: 1px solid rgba(153, 178, 255, 0.24);
    border-radius: 16px;
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28);
  }
  .admin-topbar-title {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .admin-topbar-title h1 {
    margin: 0;
    padding: 0;
    min-height: 0;
    border: 0;
    background: none;
    box-shadow: none;
    font-size: 20px;
  }
  .admin-topbar-title img { height: 36px; border-radius: 9px; }
  .admin-topbar-links {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .admin-link-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    min-height: 36px;
    border-radius: 10px;
    background: #14213d;
    border: 1px solid rgba(153, 178, 255, 0.22);
    color: #dbe4ff;
    font-size: 12.5px;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
    width: auto;
    margin: 0;
    box-shadow: none;
    transition: border-color 0.15s, background 0.15s;
  }
  .admin-link-pill:hover {
    border-color: #8eaaff;
    background: #1c2e54;
    color: #fff;
    transform: none;
    filter: none;
  }
  .admin-link-pill.lock-btn {
    color: #ffb4b9;
    border-color: rgba(255, 93, 93, 0.28);
  }
  .admin-link-pill.lock-btn:hover {
    background: rgba(255, 93, 93, 0.16);
    border-color: rgba(255, 93, 93, 0.55);
  }

  /* ===== Single Sticky Control & Tabs Bar ===== */
  .sheetbar {
    display: none;
    position: sticky;
    top: 8px;
    z-index: 60;
    flex-direction: column;
    gap: 10px;
    height: auto;
    min-height: 0;
    padding: 12px 14px;
    margin-top: 12px;
    background: rgba(8, 15, 29, 0.96);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(153, 178, 255, 0.24);
    border-radius: 16px;
    box-shadow: 0 14px 32px rgba(0, 0, 0, 0.42);
  }
  .sheetbar-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    width: 100%;
  }
  .sheetbar-row select {
    flex: 1 1 180px;
    min-width: 140px;
    height: 40px;
    min-height: 40px;
    margin: 0;
    padding: 8px 34px 8px 12px;
    border-radius: 10px;
    font-size: 13.5px;
    font-weight: 600;
  }
  .sheetbar-reload {
    width: auto !important;
    min-height: 40px !important;
    margin: 0 !important;
    padding: 8px 14px !important;
    font-size: 12.5px !important;
    white-space: nowrap;
  }
  .status-pill-inline {
    font-size: 12px;
    color: var(--mut);
    white-space: nowrap;
  }
  .admin-tabs {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
    width: 100%;
    padding-bottom: 2px;
  }
  .admin-tabs::-webkit-scrollbar { display: none; }
  .admin-tab-btn {
    flex: 1 0 auto;
    width: auto;
    min-height: 40px;
    margin: 0;
    padding: 8px 14px;
    border-radius: 11px;
    background: #111b33;
    border: 1px solid rgba(153, 178, 255, 0.16);
    color: #b4c0dc;
    font-size: 13px;
    font-weight: 600;
    box-shadow: none;
    white-space: nowrap;
  }
  .admin-tab-btn:hover {
    color: #fff;
    border-color: rgba(153, 178, 255, 0.45);
    background: #172546;
    transform: none;
    filter: none;
  }
  .admin-tab-btn.active {
    background: linear-gradient(135deg, #2b4eff, #4d6eff);
    border-color: rgba(183, 199, 255, 0.5);
    color: #fff;
    box-shadow: 0 6px 16px rgba(43, 78, 255, 0.34);
  }

  /* ===== Tab Panels ===== */
  .admin-tab-panel {
    display: none;
    margin-top: 14px;
  }
  .admin-tab-panel.active {
    display: block;
  }
  @media (min-width: 1000px) {
    .wrap {
      display: block !important;
      max-width: 1220px !important;
    }
  }

  /* ===== Single Product Picker (.product-catalog-*) ===== */
  .product-toolbar {
    display: flex;
    align-items: stretch;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 14px;
  }
  .product-toolbar .product-catalog-anchor {
    flex: 1 1 320px;
    min-width: 0;
    position: relative;
  }
  .add-prod-toggle-btn {
    width: auto !important;
    min-height: 58px !important;
    margin: 0 !important;
    padding: 12px 18px !important;
    white-space: nowrap;
    border-radius: 14px !important;
  }
  .product-catalog-toggle {
    width: 100%;
    min-height: 58px;
    margin: 0;
    padding: 8px 14px;
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
    border-radius: 14px;
    background: linear-gradient(155deg, rgba(18, 31, 57, 0.98), rgba(11, 20, 37, 0.98));
    border: 1px solid rgba(153, 178, 255, 0.28);
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.24);
  }
  .product-catalog-toggle:hover {
    border-color: #7c9bff;
    filter: none;
    transform: none;
  }
  .product-catalog-selected-media {
    width: 44px;
    height: 44px;
    border-radius: 10px;
    overflow: hidden;
    background: #080f1d;
    border: 1px solid rgba(153, 178, 255, 0.22);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .product-catalog-selected-media img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .product-catalog-placeholder { font-size: 20px; }
  .product-catalog-selected-copy {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .product-catalog-kicker {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #9bb2ff;
  }
  .product-catalog-selected-copy strong {
    font-size: 13.5px;
    color: #fff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .product-catalog-selected-meta {
    font-size: 11.5px;
    color: var(--mut);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .product-catalog-selected-price {
    font-family: var(--font-oswald), sans-serif;
    font-size: 16px;
    color: #f3d27a;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .product-catalog-chevron {
    color: #9bb2ff;
    font-size: 14px;
    flex-shrink: 0;
  }
  .product-catalog-popover {
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    right: 0;
    z-index: 95;
    background: #0b1427;
    border: 1px solid rgba(153, 178, 255, 0.38);
    border-radius: 16px;
    padding: 12px;
    box-shadow: 0 22px 54px rgba(0, 0, 0, 0.72);
  }
  .product-catalog-tools {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .product-catalog-tools input {
    flex: 1;
    min-height: 40px;
    padding: 8px 12px;
    font-size: 13.5px;
  }
  .product-catalog-tools button {
    width: auto;
    min-height: 40px;
    margin: 0;
    padding: 8px 14px;
    font-size: 12.5px;
  }
  .product-filter-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 8px;
  }
  .product-filter-pills {
    display: flex;
    gap: 6px;
  }
  .filter-pill-btn {
    width: auto !important;
    min-height: 30px !important;
    margin: 0 !important;
    padding: 4px 10px !important;
    font-size: 11.5px !important;
    border-radius: 999px !important;
    background: #14213d !important;
    border: 1px solid rgba(153, 178, 255, 0.2) !important;
    color: #b4c0dc !important;
    box-shadow: none !important;
  }
  .filter-pill-btn.active {
    background: #2b4eff !important;
    color: #fff !important;
    border-color: #8eaaff !important;
  }
  .product-catalog-count {
    font-size: 11.5px;
    color: var(--mut);
  }
  .product-catalog-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 6px;
    margin-top: 8px;
    max-height: min(360px, 52vh);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-right: 4px;
    scrollbar-width: thin;
  }
  .product-catalog-item {
    width: 100%;
    min-height: 0;
    margin: 0;
    padding: 8px 10px;
    display: flex;
    align-items: center;
    gap: 10px;
    text-align: left;
    border-radius: 11px;
    background: rgba(18, 30, 56, 0.72);
    border: 1px solid rgba(153, 178, 255, 0.14);
    box-shadow: none;
  }
  .product-catalog-item:hover {
    background: rgba(43, 78, 255, 0.22);
    border-color: rgba(153, 178, 255, 0.45);
    transform: none;
    filter: none;
  }
  .product-catalog-item[aria-pressed="true"] {
    background: rgba(43, 78, 255, 0.34);
    border-color: #6f8bff;
  }
  .product-catalog-image-wrap {
    position: relative;
    width: 40px;
    height: 40px;
    border-radius: 8px;
    overflow: hidden;
    background: #080f1d;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .product-catalog-image-wrap img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .product-catalog-item-copy {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .product-catalog-item-name {
    font-size: 12.5px;
    font-weight: 600;
    color: #f2f5ff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .product-catalog-item-meta {
    font-size: 11px;
    color: var(--mut);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .product-catalog-item-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 3px;
    flex-shrink: 0;
  }
  .product-catalog-item-price {
    font-family: var(--font-oswald), sans-serif;
    font-size: 13px;
    color: #f3d27a;
  }
  .stock-pill {
    font-size: 9.5px;
    font-weight: 800;
    padding: 1px 6px;
    border-radius: 999px;
    letter-spacing: 0.04em;
  }
  .stock-pill.ok {
    background: rgba(46, 204, 113, 0.16);
    color: #5fe39b;
    border: 1px solid rgba(46, 204, 113, 0.32);
  }
  .stock-pill.sold {
    background: rgba(255, 93, 93, 0.16);
    color: #ff9a9a;
    border: 1px solid rgba(255, 93, 93, 0.35);
  }
  .product-catalog-empty {
    font-size: 12.5px;
    color: var(--mut);
    text-align: center;
    padding: 18px 8px;
  }

  /* ===== Editor Produk 2 Kolom & Preview Non-Sticky ===== */
  .add-drawer-card {
    margin-bottom: 14px;
    border-color: rgba(46, 204, 113, 0.35) !important;
  }
  .editor-layout-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
    align-items: start;
  }
  @media (min-width: 960px) {
    .editor-layout-grid {
      grid-template-columns: 1.15fr 0.85fr;
      gap: 20px;
    }
  }
  .editor-preview-box {
    display: flex;
    gap: 14px;
    align-items: center;
    padding: 12px 14px;
    border-radius: 14px;
    background: rgba(8, 15, 29, 0.72);
    border: 1px solid rgba(153, 178, 255, 0.2);
    margin-bottom: 14px;
  }
  #prevImg {
    width: 72px;
    height: 72px;
    object-fit: cover;
    border-radius: 11px;
    background: #080f1d;
    border: 1px solid rgba(153, 178, 255, 0.22);
    flex-shrink: 0;
  }
  .form-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 12px;
  }
  @media (max-width: 480px) {
    .form-grid-2 { grid-template-columns: 1fr; }
  }
  .editor-panel-box {
    padding: 16px;
    border-radius: 16px;
    background: rgba(12, 21, 41, 0.68);
    border: 1px solid rgba(153, 178, 255, 0.16);
  }
  .editor-panel-box h3 {
    margin: 0 0 10px;
    font-size: 13.5px;
    color: #aebfff;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .product-editor-actions {
    position: static;
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 18px;
    padding: 14px 16px;
    border-radius: 14px;
    background: rgba(8, 15, 29, 0.65);
    border: 1px solid rgba(153, 178, 255, 0.22);
  }
  .wrap button.succ {
    background: linear-gradient(135deg, #16a34a, #15803d);
  }
  .wrap select {
    -webkit-appearance: none !important;
    -moz-appearance: none !important;
    appearance: none !important;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2 4.5l4 3.5 4-3.5' fill='none' stroke='%239bb2ff' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") !important;
    background-repeat: no-repeat !important;
    background-position: right 14px center !important;
    padding-right: 38px !important;
  }
  .product-editor-actions #saveAllBtn {
    flex: 1 1 200px;
    margin: 0;
    min-height: 46px;
  }
  .product-editor-actions #delBtn {
    width: auto;
    margin: 0;
    min-height: 46px;
    padding: 12px 16px;
  }
  .product-editor-actions #statusAll {
    flex: 1 0 100%;
    margin: 0;
  }

  /* ===== Tab Kategori & Akun Grid ===== */
  .two-col-desktop {
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
    align-items: start;
  }
  @media (min-width: 900px) {
    .two-col-desktop { grid-template-columns: 1fr 1fr; }
  }

  /* ===== Accordions di Tab Toko & Event ===== */
  .admin-acc {
    background: linear-gradient(155deg, rgba(18, 31, 57, 0.98), rgba(11, 20, 37, 0.98));
    border: 1px solid rgba(153, 178, 255, 0.22);
    border-radius: 16px;
    margin-bottom: 12px;
    overflow: hidden;
  }
  .admin-acc > summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 15px 18px;
    font-size: 14.5px;
    font-weight: 700;
    color: #eef3ff;
    cursor: pointer;
    list-style: none;
    user-select: none;
  }
  .admin-acc > summary::-webkit-details-marker { display: none; }
  .admin-acc > summary::after {
    content: "▾";
    color: #9bb2ff;
    font-size: 14px;
    transition: transform 0.15s ease;
  }
  .admin-acc[open] > summary::after {
    transform: rotate(180deg);
  }
  .admin-acc[open] > summary {
    border-bottom: 1px solid rgba(153, 178, 255, 0.14);
  }
  .admin-acc-body {
    padding: 16px 18px 18px;
  }
  .admin-acc-body .card {
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    box-shadow: none;
  }

  /* ===== Deskripsi Panjang & Popup Kertas Tulis (2000+ Kata Menurun ke Bawah) ===== */
  #descInput,
  #addDesc {
    min-height: 112px !important;
    line-height: 1.65 !important;
    white-space: pre-wrap !important;
    overflow-wrap: anywhere !important;
    word-break: break-word !important;
    overflow-x: hidden !important;
    overflow-y: auto !important;
    resize: vertical !important;
  }
  .admin-desc-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    margin: 10px 0 6px;
  }
  .admin-desc-bar-left {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .admin-desc-stat {
    font-size: 11.5px;
    font-weight: 700;
    color: #f3d27a;
    background: rgba(243, 210, 122, 0.1);
    border: 1px solid rgba(243, 210, 122, 0.28);
    padding: 2px 9px;
    border-radius: 999px;
  }
  .admin-desc-paper-trigger {
    width: auto !important;
    min-height: 32px !important;
    margin: 0 !important;
    padding: 6px 12px !important;
    border-radius: 9px !important;
    border: 1px solid rgba(138, 173, 255, 0.45) !important;
    background: linear-gradient(135deg, rgba(43, 78, 255, 0.28), rgba(16, 29, 64, 0.92)) !important;
    color: #eef4ff !important;
    font-size: 12px !important;
    font-weight: 700 !important;
    cursor: pointer;
    box-shadow: none !important;
  }
  .admin-desc-paper-trigger:hover {
    border-color: #f3d27a !important;
    color: #fde68a !important;
  }
  .adp-overlay {
    display: none;
    position: fixed;
    inset: 0;
    z-index: 9999;
    background: rgba(4, 7, 18, 0.84);
    padding: 16px;
    box-sizing: border-box;
    align-items: center;
    justify-content: center;
  }
  .adp-overlay.open {
    display: flex;
  }
  .adp-modal {
    width: min(1120px, 96vw);
    height: min(86vh, 780px);
    display: flex;
    flex-direction: column;
    border-radius: 18px;
    overflow: hidden;
    background: linear-gradient(165deg, #101b38 0%, #070c1b 100%);
    border: 1px solid rgba(165, 224, 255, 0.28);
    border-top: 1px solid rgba(243, 210, 122, 0.55);
    box-shadow: 0 28px 80px rgba(0, 0, 0, 0.78);
  }
  .adp-head {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 13px 18px;
    background: rgba(12, 22, 48, 0.96);
    border-bottom: 1px solid rgba(165, 224, 255, 0.18);
  }
  .adp-head-title {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .adp-head-title small {
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: #f3d27a;
    text-transform: uppercase;
  }
  .adp-head-title strong {
    font-size: 15px;
    color: #ffffff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .adp-close-x {
    width: 34px !important;
    min-height: 34px !important;
    margin: 0 !important;
    padding: 0 !important;
    border-radius: 50% !important;
    border: 1px solid rgba(208, 240, 255, 0.35) !important;
    background: rgba(8, 13, 30, 0.8) !important;
    color: #fff !important;
    font-size: 15px !important;
    font-weight: 800 !important;
    flex-shrink: 0;
    box-shadow: none !important;
  }
  .adp-tools {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    padding: 9px 18px;
    background: rgba(9, 16, 36, 0.9);
    border-bottom: 1px solid rgba(165, 224, 255, 0.14);
  }
  .adp-tool-btn {
    width: auto !important;
    min-height: 30px !important;
    margin: 0 !important;
    padding: 5px 10px !important;
    border-radius: 8px !important;
    border: 1px solid rgba(153, 178, 255, 0.25) !important;
    background: #132142 !important;
    color: #dce6ff !important;
    font-size: 12px !important;
    font-weight: 600 !important;
    box-shadow: none !important;
  }
  .adp-tool-btn:hover {
    border-color: #8eaaff !important;
    color: #fff !important;
  }
  .adp-grid {
    flex: 1 1 auto;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 0.95fr);
    overflow: hidden;
  }
  .adp-pane {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    padding: 14px 18px;
    overflow: hidden;
  }
  .adp-pane.preview-pane {
    border-left: 1px solid rgba(165, 224, 255, 0.16);
    background: rgba(7, 13, 29, 0.72);
  }
  .adp-pane-lbl {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #9cb4e8;
    margin-bottom: 8px;
  }
  .adp-textarea {
    flex: 1 1 auto;
    width: 100%;
    height: 100%;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 16px 18px !important;
    border-radius: 13px !important;
    background: #0b142b !important;
    border: 1px solid rgba(165, 224, 255, 0.22) !important;
    color: #f1f6ff !important;
    font-family: inherit !important;
    font-size: 14.5px !important;
    line-height: 1.8 !important;
    white-space: pre-wrap !important;
    overflow-wrap: anywhere !important;
    word-break: break-word !important;
    overflow-x: hidden !important;
    overflow-y: auto !important;
    resize: none !important;
    box-sizing: border-box !important;
  }
  .adp-preview-sheet {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 16px 18px;
    border-radius: 13px;
    background: linear-gradient(180deg, rgba(22, 34, 68, 0.56) 0%, rgba(11, 19, 42, 0.72) 100%);
    border: 1px solid rgba(165, 224, 255, 0.16);
    color: #ebf2ff;
    font-size: 14px;
    line-height: 1.82;
    white-space: pre-line;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
  .adp-foot {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding: 12px 18px;
    background: rgba(7, 12, 27, 0.98);
    border-top: 1px solid rgba(165, 224, 255, 0.18);
  }
  .adp-foot-stat {
    font-size: 12.5px;
    font-weight: 700;
    color: #a9bce2;
  }
  .adp-foot-acts {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .adp-btn-cancel {
    width: auto !important;
    min-height: 40px !important;
    margin: 0 !important;
    padding: 8px 16px !important;
    border-radius: 10px !important;
    background: rgba(255, 255, 255, 0.06) !important;
    border: 1px solid rgba(165, 224, 255, 0.24) !important;
    color: #d6e2ff !important;
    font-weight: 700 !important;
    box-shadow: none !important;
  }
  .adp-btn-apply {
    width: auto !important;
    min-height: 40px !important;
    margin: 0 !important;
    padding: 8px 18px !important;
    border-radius: 10px !important;
    background: linear-gradient(135deg, #2b4eff, #1839e0) !important;
    border: 1px solid rgba(165, 224, 255, 0.35) !important;
    color: #ffffff !important;
    font-weight: 800 !important;
  }
  @media (max-width: 820px) {
    .adp-grid {
      grid-template-columns: 1fr;
    }
    .adp-pane.preview-pane {
      display: none;
    }
    .adp-modal.show-preview .adp-pane.write-pane {
      display: none;
    }
    .adp-modal.show-preview .adp-pane.preview-pane {
      display: flex;
      border-left: 0;
    }
  }
`;

export default function AdminPage() {
  return (
    <>
      <Head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Admin — Rockstar.Store</title>
        <meta name="robots" content="noindex, nofollow" />
        <meta name="description" content="Panel admin Rockstar.Store (privat)." />
        <link rel="icon" type="image/png" href="/ROCKSTARICON.png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/ROCKSTARICON.png" />
        <style dangerouslySetInnerHTML={{ __html: adminStyles + productEditorStyles }} />
      </Head>
      <div className={oswald.variable} dangerouslySetInnerHTML={{ __html: adminMarkup }} />
      <PageScripts sources={pageScripts} />
    </>
  );
}
