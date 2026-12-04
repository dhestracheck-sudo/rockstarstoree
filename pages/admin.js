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
  '/site-scripts/admin-01.js?v=admin-pro-20261203ig6',
  '/site-scripts/admin-jual-akun.js?v=20261128ja12',
  '/site-scripts/admin-02.js?v=admin-pro-20261128ja2',
  '/site-scripts/admin-n8n-ig.js?v=20261204remotion1',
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

  /* ===== ADMIN PRO UX: KPI STRIP, QUICK ACTIONS, DROPZONE, STICKY SAVE BAR & TOASTS ===== */
  .admin-kpi-bar {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
    margin-bottom: 12px;
  }
  @media (max-width: 640px) {
    .admin-kpi-bar {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
    }
    .sheetbar {
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      padding: 8px 10px !important;
      gap: 7px !important;
    }
    .admin-topbar {
      padding: 10px 12px !important;
    }
    .product-catalog-popover {
      position: fixed !important;
      top: 12px !important;
      left: 10px !important;
      right: 10px !important;
      max-height: 82vh !important;
      overflow-y: auto !important;
      z-index: 999 !important;
    }
  }
  .admin-kpi-card {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 10px 12px;
    border-radius: 13px;
    background: linear-gradient(155deg, rgba(17, 29, 58, 0.92), rgba(10, 17, 36, 0.96));
    border: 1px solid rgba(153, 178, 255, 0.2);
    text-align: left;
    cursor: pointer;
    margin: 0 !important;
    min-height: 0 !important;
    width: 100% !important;
    box-shadow: none !important;
    transition: border-color 0.16s ease, transform 0.14s ease;
  }
  .admin-kpi-card:hover {
    border-color: rgba(153, 178, 255, 0.5);
    transform: translateY(-1px);
  }
  .admin-kpi-card small {
    font-size: 10.5px;
    font-weight: 700;
    color: #9bb0d6;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .admin-kpi-card strong {
    font-family: var(--font-oswald), sans-serif;
    font-size: 20px;
    line-height: 1.15;
    color: #ffffff;
  }
  .admin-kpi-card.is-ready strong { color: #5fe39b; }
  .admin-kpi-card.is-sold strong { color: #ff8e97; }
  .admin-kpi-card.is-cat strong { color: #f3d27a; }

  .admin-quick-bar {
    display: flex;
    align-items: center;
    gap: 7px;
    flex-wrap: wrap;
    margin: -4px 0 14px;
    padding: 9px 10px;
    border-radius: 12px;
    background: rgba(9, 16, 36, 0.85);
    border: 1px solid rgba(153, 178, 255, 0.18);
  }
  .admin-qbtn {
    width: auto !important;
    min-height: 36px !important;
    margin: 0 !important;
    padding: 6px 12px !important;
    border-radius: 9px !important;
    font-size: 12px !important;
    font-weight: 700 !important;
    border: 1px solid rgba(153, 178, 255, 0.24) !important;
    background: #142244 !important;
    color: #e4ecff !important;
    box-shadow: none !important;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    white-space: nowrap;
  }
  .admin-qbtn:hover {
    border-color: #8eaaff !important;
    color: #ffffff !important;
  }
  .admin-qbtn.q-sold {
    background: rgba(244, 63, 94, 0.16) !important;
    border-color: rgba(244, 63, 94, 0.45) !important;
    color: #ff9ba8 !important;
  }
  .admin-qbtn.q-ready {
    background: rgba(22, 163, 74, 0.2) !important;
    border-color: rgba(74, 222, 128, 0.45) !important;
    color: #86efac !important;
  }
  .admin-qbtn.q-dup {
    background: rgba(243, 210, 122, 0.12) !important;
    border-color: rgba(243, 210, 122, 0.4) !important;
    color: #fde68a !important;
  }

  .admin-cat-filter-sel {
    height: 32px !important;
    min-height: 32px !important;
    margin: 0 !important;
    padding: 4px 30px 4px 10px !important;
    font-size: 12px !important;
    border-radius: 9px !important;
    width: auto !important;
    max-width: 220px;
  }

  .quick-helper-chips {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
    margin-top: 5px;
  }
  .qchip-btn {
    width: auto !important;
    min-height: 26px !important;
    margin: 0 !important;
    padding: 2px 8px !important;
    border-radius: 7px !important;
    font-size: 11px !important;
    font-weight: 700 !important;
    background: #132142 !important;
    border: 1px solid rgba(153, 178, 255, 0.24) !important;
    color: #cddbff !important;
    box-shadow: none !important;
    cursor: pointer;
  }
  .qchip-btn:hover {
    border-color: #f3d27a !important;
    color: #fde68a !important;
  }

  .slide-dropzone {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 14px 12px;
    margin: 8px 0;
    border-radius: 12px;
    border: 1.5px dashed rgba(138, 173, 255, 0.45);
    background: rgba(16, 30, 66, 0.45);
    color: #c8d8ff;
    font-size: 12.5px;
    font-weight: 600;
    text-align: center;
    cursor: pointer;
    transition: border-color 0.16s ease, background 0.16s ease;
  }
  .slide-dropzone small {
    font-size: 11px;
    color: #8fa6d4;
    font-weight: 500;
  }
  .slide-dropzone.is-over {
    border-color: #f3d27a;
    background: rgba(43, 78, 255, 0.22);
    color: #ffffff;
  }

  /* Floating Sticky Unsaved Bar */
  .admin-dirty-bar {
    position: fixed;
    left: 50%;
    bottom: 14px;
    transform: translate(-50%, 120%);
    z-index: 9500;
    width: min(680px, calc(100vw - 24px));
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding: 11px 14px;
    border-radius: 15px;
    background: linear-gradient(135deg, rgba(16, 28, 60, 0.98), rgba(8, 14, 32, 0.99));
    border: 1px solid rgba(243, 210, 122, 0.65);
    box-shadow: 0 18px 46px rgba(0, 0, 0, 0.78), 0 0 24px rgba(243, 210, 122, 0.18);
    opacity: 0;
    pointer-events: none;
    transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease;
  }
  .admin-dirty-bar.show {
    transform: translate(-50%, 0);
    opacity: 1;
    pointer-events: auto;
  }
  .admin-dirty-msg {
    font-size: 12.5px;
    font-weight: 700;
    color: #fde68a;
  }
  .admin-dirty-acts {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .admin-dirty-reset {
    width: auto !important;
    min-height: 36px !important;
    margin: 0 !important;
    padding: 6px 12px !important;
    border-radius: 9px !important;
    background: rgba(255, 255, 255, 0.08) !important;
    border: 1px solid rgba(153, 178, 255, 0.26) !important;
    color: #dbe4ff !important;
    font-size: 12px !important;
    font-weight: 700 !important;
    box-shadow: none !important;
  }
  .admin-dirty-save {
    width: auto !important;
    min-height: 38px !important;
    margin: 0 !important;
    padding: 7px 16px !important;
    border-radius: 9px !important;
    background: linear-gradient(135deg, #16a34a, #15803d) !important;
    border: 1px solid rgba(134, 239, 172, 0.45) !important;
    color: #ffffff !important;
    font-size: 12.5px !important;
    font-weight: 800 !important;
  }

  /* Modern Floating Toast Stack */
  .admin-toast-stack {
    position: fixed;
    top: 16px;
    right: 16px;
    z-index: 10200;
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-width: min(360px, calc(100vw - 32px));
    pointer-events: none;
  }
  .admin-toast {
    pointer-events: auto;
    padding: 11px 14px;
    border-radius: 12px;
    font-size: 12.5px;
    font-weight: 700;
    color: #ffffff;
    background: rgba(12, 22, 48, 0.97);
    border: 1px solid rgba(138, 173, 255, 0.45);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.62);
    cursor: pointer;
    animation: adminToastIn 0.2s ease;
  }
  .admin-toast.ok { border-color: rgba(74, 222, 128, 0.65); background: linear-gradient(135deg, rgba(16, 48, 32, 0.97), rgba(10, 26, 22, 0.98)); color: #bbf7d0; }
  .admin-toast.warn { border-color: rgba(251, 191, 36, 0.65); background: linear-gradient(135deg, rgba(54, 38, 12, 0.97), rgba(28, 20, 8, 0.98)); color: #fde68a; }
  .admin-toast.err { border-color: rgba(248, 113, 113, 0.7); background: linear-gradient(135deg, rgba(64, 16, 24, 0.97), rgba(34, 10, 14, 0.98)); color: #fecaca; }
  @keyframes adminToastIn {
    from { opacity: 0; transform: translateY(-8px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }

  /* ===== Tab Inbox Pengajuan Jual Akun ===== */
  .ja-tab-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 19px;
    height: 19px;
    padding: 0 5px;
    margin-left: 5px;
    border-radius: 999px;
    background: #22c55e;
    color: #052e16;
    font-size: 11px;
    font-weight: 800;
  }
  .ja-inbox-stats {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }
  .ja-stat-chip {
    padding: 5px 11px;
    border-radius: 999px;
    background: rgba(10, 20, 42, 0.85);
    border: 1px solid rgba(153, 178, 255, 0.22);
    font-size: 12px;
    color: #cbd5e1;
  }
  .ja-stat-chip b { color: #fde68a; }
  .ja-filter-bar {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }
  .ja-inbox-list {
    display: grid;
    gap: 12px;
    margin-top: 8px;
  }
  .ja-inbox-card {
    background: rgba(8, 15, 31, 0.9);
    border: 1px solid rgba(153, 178, 255, 0.22);
    border-radius: 15px;
    padding: 14px 15px;
    display: grid;
    gap: 10px;
  }
  .ja-inbox-card.is-baru { border-color: rgba(74, 222, 128, 0.52); }
  .ja-inbox-card.is-ditolak { opacity: 0.78; }
  .ja-card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }
  .ja-card-badges {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    font-size: 13px;
  }
  .ja-badge {
    display: inline-flex;
    align-items: center;
    padding: 3px 9px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.03em;
  }
  .ja-badge.polos { background: rgba(34, 197, 94, 0.16); border: 1px solid rgba(74, 222, 128, 0.45); color: #86efac; }
  .ja-badge.email { background: rgba(245, 158, 11, 0.16); border: 1px solid rgba(251, 191, 36, 0.45); color: #fde68a; }
  .ja-badge.st-baru { background: rgba(59, 130, 246, 0.22); color: #93c5fd; }
  .ja-badge.st-hub { background: rgba(168, 85, 247, 0.22); color: #e9d5ff; }
  .ja-badge.st-done { background: rgba(34, 197, 94, 0.2); color: #86efac; }
  .ja-badge.st-rej { background: rgba(239, 68, 68, 0.2); color: #fca5a5; }
  .ja-card-price {
    font-family: var(--font-oswald), sans-serif;
    font-size: 21px;
    color: #f3d27a;
    letter-spacing: 0.02em;
  }
  .ja-card-meta {
    font-size: 12px;
    color: var(--mut);
  }
  .ja-card-meta b { color: #f8fafc; }
  .ja-spek-box {
    white-space: pre-wrap;
    word-break: break-word;
    padding: 10px 12px;
    border-radius: 11px;
    background: rgba(17, 29, 58, 0.65);
    border: 1px solid rgba(153, 178, 255, 0.16);
    font-size: 13px;
    line-height: 1.55;
    color: #eef2ff;
    max-height: 180px;
    overflow-y: auto;
  }
  .ja-photos-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .ja-photo-thumb {
    position: relative;
    width: 78px;
    height: 78px;
    margin: 0 !important;
    padding: 0 !important;
    border-radius: 10px !important;
    overflow: hidden;
    border: 1px solid rgba(153, 178, 255, 0.32) !important;
    background: #060b18 !important;
    display: block;
    cursor: pointer;
    flex-shrink: 0;
  }
  .ja-photo-thumb:hover {
    border-color: #fde68a !important;
  }
  .ja-photo-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .ja-thumb-idx {
    position: absolute;
    left: 4px;
    bottom: 4px;
    padding: 1px 5px;
    border-radius: 999px;
    background: rgba(3, 6, 16, 0.82);
    color: #f8fafc;
    font-size: 10px;
    font-weight: 800;
    line-height: 1.2;
  }
  .ja-more-photos-btn {
    width: 78px;
    height: 78px;
    margin: 0 !important;
    padding: 6px !important;
    border-radius: 10px !important;
    border: 1.5px dashed rgba(124, 155, 255, 0.55) !important;
    background: rgba(23, 37, 74, 0.82) !important;
    color: #dbeafe !important;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    cursor: pointer;
    line-height: 1.15;
  }
  .ja-more-photos-btn strong {
    font-size: 13px;
    color: #fde68a;
  }
  .ja-more-photos-btn span {
    font-size: 10px;
    color: #93c5fd;
    font-weight: 600;
  }
  .ja-more-photos-btn:hover {
    border-color: #fde68a !important;
    background: rgba(34, 54, 108, 0.92) !important;
  }
  .ja-loadmore-btn {
    width: 100%;
    margin: 6px 0 0 !important;
    padding: 11px 14px !important;
    border-radius: 11px !important;
    border: 1px solid rgba(124, 155, 255, 0.35) !important;
    background: rgba(15, 25, 52, 0.9) !important;
    color: #dbeafe !important;
    font-size: 13px !important;
    font-weight: 700 !important;
    cursor: pointer;
  }
  .ja-loadmore-btn:hover {
    border-color: #7c9bff !important;
    background: rgba(30, 48, 96, 0.95) !important;
  }
  .ja-reject-btn {
    width: auto !important;
    margin: 0 0 0 auto !important;
    min-height: 40px !important;
    padding: 8px 14px !important;
    border-radius: 10px !important;
    border: 1px solid rgba(248, 113, 113, 0.48) !important;
    background: rgba(127, 29, 29, 0.28) !important;
    color: #fecaca !important;
    font-size: 12.5px !important;
    font-weight: 800 !important;
    cursor: pointer;
  }
  .ja-reject-btn:hover {
    background: rgba(185, 28, 28, 0.45) !important;
    border-color: #f87171 !important;
    color: #ffffff !important;
  }
  .ja-restore-btn {
    width: auto !important;
    margin: 0 !important;
    min-height: 40px !important;
    padding: 8px 14px !important;
    border-radius: 10px !important;
    border: 1px solid rgba(125, 152, 255, 0.45) !important;
    background: rgba(30, 58, 138, 0.34) !important;
    color: #dbeafe !important;
    font-size: 12.5px !important;
    font-weight: 800 !important;
    cursor: pointer;
  }
  .ja-restore-btn:hover {
    background: rgba(37, 99, 235, 0.48) !important;
    border-color: #93c5fd !important;
  }
  .ja-trash-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding: 12px 14px;
    border-radius: 13px;
    background: rgba(127, 29, 29, 0.22);
    border: 1px solid rgba(248, 113, 113, 0.42);
    margin-bottom: 4px;
  }
  .ja-trash-info {
    display: grid;
    gap: 2px;
  }
  .ja-trash-info strong {
    font-size: 13.5px;
    color: #fecaca;
  }
  .ja-trash-info span {
    font-size: 12px;
    color: #cbd5e1;
  }
  .ja-trash-purge-all {
    width: auto !important;
    margin: 0 !important;
    min-height: 38px !important;
    padding: 8px 14px !important;
    font-size: 12.5px !important;
    font-weight: 800 !important;
    border-radius: 10px !important;
  }
  .ja-card-acts {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    padding-top: 6px;
    border-top: 1px solid rgba(153, 178, 255, 0.12);
  }
  .ja-wa-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 9px 14px;
    min-height: 40px;
    border-radius: 10px;
    background: linear-gradient(135deg, #25d366, #16a34a);
    color: #052e16;
    font-size: 12.5px;
    font-weight: 800;
    text-decoration: none;
  }
  .ja-wa-btn:hover { filter: brightness(1.08); }
  .ja-status-sel {
    width: auto !important;
    min-width: 132px;
    min-height: 40px !important;
    height: 40px !important;
    margin: 0 !important;
    padding: 6px 32px 6px 10px !important;
    font-size: 12.5px !important;
    border-radius: 10px !important;
  }
  .ja-del-btn {
    width: auto !important;
    min-height: 40px !important;
    margin: 0 0 0 auto !important;
    padding: 7px 13px !important;
    font-size: 12px !important;
    border-radius: 10px !important;
  }

  /* ===== Galeri Lightbox Geser Admin Jual Akun (0% backdrop-filter blur, HP Kentang Safe) ===== */
  .ja-lb-overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: none;
    flex-direction: column;
    justify-content: space-between;
    background: rgba(3, 6, 14, 0.96);
    padding: 12px 12px max(14px, env(safe-area-inset-bottom));
    user-select: none;
    -webkit-user-select: none;
  }
  .ja-lb-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding: 4px 4px 8px;
  }
  .ja-lb-counter {
    font-size: 13.5px;
    font-weight: 800;
    color: #fde68a;
  }
  .ja-lb-top-acts {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .ja-lb-raw {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 7px 12px;
    border-radius: 999px;
    border: 1px solid rgba(153, 178, 255, 0.35);
    background: rgba(15, 24, 48, 0.9);
    color: #dbeafe;
    font-size: 12px;
    font-weight: 700;
    text-decoration: none;
  }
  .ja-lb-close {
    width: auto !important;
    margin: 0 !important;
    padding: 7px 14px !important;
    min-height: 36px !important;
    border-radius: 999px !important;
    border: 1px solid rgba(248, 113, 113, 0.5) !important;
    background: rgba(153, 27, 27, 0.45) !important;
    color: #ffffff !important;
    font-size: 12.5px !important;
    font-weight: 800 !important;
    cursor: pointer;
  }
  .ja-lb-stage {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    touch-action: pan-y;
  }
  .ja-lb-img-wrap {
    display: flex;
    align-items: center;
    justify-content: center;
    max-width: 100%;
    max-height: 100%;
    will-change: transform;
  }
  .ja-lb-img-wrap img {
    max-width: 92vw;
    max-height: 70vh;
    width: auto;
    height: auto;
    object-fit: contain;
    border-radius: 12px;
    border: 1px solid rgba(153, 178, 255, 0.25);
    background: #060b18;
    display: block;
  }
  .ja-lb-nav {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    z-index: 3;
    width: 46px !important;
    height: 46px !important;
    min-height: 46px !important;
    margin: 0 !important;
    padding: 0 !important;
    border-radius: 999px !important;
    border: 1px solid rgba(243, 210, 122, 0.55) !important;
    background: rgba(8, 15, 32, 0.88) !important;
    color: #fde68a !important;
    font-size: 20px !important;
    font-weight: 900 !important;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55);
  }
  .ja-lb-nav.prev { left: 8px; }
  .ja-lb-nav.next { right: 8px; }
  .ja-lb-nav:hover {
    background: rgba(30, 50, 102, 0.95) !important;
  }
  .ja-lb-bottom {
    display: grid;
    gap: 6px;
    justify-items: center;
    padding-top: 10px;
  }
  .ja-lb-pills {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    flex-wrap: wrap;
    max-width: 100%;
  }
  .ja-lb-pill {
    width: 34px !important;
    height: 34px !important;
    min-height: 34px !important;
    margin: 0 !important;
    padding: 0 !important;
    border-radius: 10px !important;
    border: 1px solid rgba(153, 178, 255, 0.3) !important;
    background: rgba(15, 24, 48, 0.9) !important;
    color: #cbd5e1 !important;
    font-size: 12.5px !important;
    font-weight: 800 !important;
    cursor: pointer;
  }
  .ja-lb-pill.active {
    background: linear-gradient(135deg, #34d399, #10b981) !important;
    border-color: #fde68a !important;
    color: #031d11 !important;
  }
  .ja-lb-hint {
    font-size: 11.5px;
    color: #94a3b8;
    text-align: center;
  }
  @media (max-width: 560px) {
    .ja-lb-nav {
      width: 40px !important;
      height: 40px !important;
      min-height: 40px !important;
      font-size: 18px !important;
    }
    .ja-lb-nav.prev { left: 4px; }
    .ja-lb-nav.next { right: 4px; }
    .ja-lb-img-wrap img {
      max-width: 96vw;
      max-height: 66vh;
    }
  }

  /* ===== Auto-Upload Instagram via n8n (Admin Only, Solid & 0% Blur) ===== */
  .admin-qbtn.q-ig {
    background: linear-gradient(135deg, #d62976, #962fbf) !important;
    border-color: rgba(251, 182, 206, 0.55) !important;
    color: #ffffff !important;
    font-weight: 800 !important;
  }
  .admin-qbtn.q-ig.is-posted {
    background: linear-gradient(135deg, #059669, #10b981) !important;
    border-color: rgba(167, 243, 208, 0.65) !important;
    color: #031d11 !important;
  }
  .ig-modal-overlay {
    position: fixed;
    inset: 0;
    z-index: 9998;
    display: none;
    align-items: center;
    justify-content: center;
    padding: 14px;
    background: rgba(3, 6, 16, 0.92);
  }
  .ig-modal-overlay.open,
  .ig-modal-overlay.is-open {
    display: flex;
  }
  .ig-modal-box {
    width: 100%;
    max-width: 620px;
    max-height: 92vh;
    display: flex;
    flex-direction: column;
    border-radius: 18px;
    background: #0b142a;
    border: 1.5px solid #2b458a;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.72);
    overflow: hidden;
  }
  .ig-modal-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 14px 16px;
    background: #101c3b;
    border-bottom: 1px solid #243970;
  }
  .ig-modal-head small {
    display: block;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: #f472b6;
  }
  .ig-modal-head strong {
    display: block;
    font-size: 15px;
    color: #ffffff;
    margin-top: 2px;
  }
  .ig-modal-close {
    width: 36px !important;
    height: 36px !important;
    min-height: 36px !important;
    margin: 0 !important;
    padding: 0 !important;
    border-radius: 10px !important;
    background: #1a274d !important;
    border: 1px solid #324a8a !important;
    color: #e2e8f0 !important;
    flex-shrink: 0;
  }
  .ig-modal-body {
    padding: 14px 16px;
    overflow-y: auto;
    flex: 1;
    min-height: 0;
  }
  .ig-conn-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }
  .ig-conn-pill {
    font-size: 11.5px;
    font-weight: 700;
    padding: 5px 10px;
    border-radius: 999px;
  }
  .ig-conn-pill.is-ok {
    background: #07261f;
    border: 1px solid #10b981;
    color: #a7f3d0;
  }
  .ig-conn-pill.is-warn {
    background: #2b1d07;
    border: 1px solid #f59e0b;
    color: #fde68a;
  }
  .ig-link-cfg {
    width: auto !important;
    margin: 0 !important;
    min-height: 30px !important;
    padding: 5px 10px !important;
    font-size: 11.5px !important;
    border-radius: 8px !important;
    background: #162347 !important;
    border: 1px solid #30498a !important;
    color: #cbd5e1 !important;
    box-shadow: none !important;
  }
  .ig-mode-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-bottom: 12px;
  }
  .ig-mode-btn {
    margin: 0 !important;
    min-height: 40px !important;
    padding: 8px 12px !important;
    border-radius: 11px !important;
    background: #0e1936 !important;
    border: 1.5px solid #263d78 !important;
    color: #cbd5e1 !important;
    font-size: 12.5px !important;
    box-shadow: none !important;
  }
  .ig-mode-btn.active {
    background: linear-gradient(135deg, #d62976, #962fbf) !important;
    border-color: #f9a8d4 !important;
    color: #ffffff !important;
  }
  .ig-sec-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    font-weight: 700;
    color: #dbeafe;
    margin-bottom: 7px;
  }
  .ig-sec-head b {
    color: #fde047;
    font-size: 12px;
  }
  .ig-photo-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(74px, 1fr));
    gap: 8px;
  }
  .ig-photo-tile {
    position: relative;
    margin: 0 !important;
    padding: 0 !important;
    aspect-ratio: 1 / 1;
    border-radius: 10px !important;
    overflow: hidden;
    border: 2px solid #24386c !important;
    background: #060d20 !important;
    box-shadow: none !important;
    opacity: 0.52;
  }
  .ig-photo-tile.is-sel {
    border-color: #f472b6 !important;
    opacity: 1;
  }
  .ig-photo-tile img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .ig-photo-ord {
    position: absolute;
    top: 4px;
    right: 4px;
    min-width: 22px;
    height: 22px;
    padding: 0 5px;
    border-radius: 999px;
    background: #0b142a;
    border: 1px solid #f472b6;
    color: #ffffff;
    font-size: 11px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .ig-photo-tile.is-sel .ig-photo-ord {
    background: #d62976;
  }
  .ig-empty-photo {
    grid-column: 1 / -1;
    padding: 12px;
    border-radius: 10px;
    background: #2b1318;
    border: 1px solid #f87171;
    color: #fecaca;
    font-size: 12.5px;
  }
  .ig-mini-btn {
    width: auto !important;
    margin: 0 !important;
    min-height: 26px !important;
    padding: 3px 9px !important;
    font-size: 11px !important;
    border-radius: 7px !important;
    background: #162347 !important;
    border: 1px solid #30498a !important;
    color: #dbeafe !important;
    box-shadow: none !important;
  }
  .ig-caption-ta {
    width: 100%;
    min-height: 150px;
    font-size: 13px !important;
    line-height: 1.5;
    background: #060d21 !important;
    border: 1.5px solid #263f82 !important;
  }
  .ig-story-note {
    margin-top: 12px;
    padding: 10px 12px;
    border-radius: 11px;
    background: #0d1c3d;
    border: 1px solid #304c96;
    color: #dbeafe;
    font-size: 12px;
    line-height: 1.55;
  }
  .ig-result-box {
    margin-top: 12px;
    padding: 10px 12px;
    border-radius: 11px;
    font-size: 12.5px;
    font-weight: 700;
    line-height: 1.5;
  }
  .ig-result-box.is-loading {
    background: #0c1a3a;
    border: 1px solid #3b82f6;
    color: #bfdbfe;
  }
  .ig-result-box.is-ok {
    background: #07261f;
    border: 1px solid #10b981;
    color: #a7f3d0;
  }
  .ig-result-box.is-err {
    background: #2b0f16;
    border: 1px solid #f87171;
    color: #fecaca;
  }
  .ig-modal-foot {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    padding: 12px 16px;
    background: #101c3b;
    border-top: 1px solid #243970;
  }
  .ig-btn-cancel {
    width: auto !important;
    margin: 0 !important;
    min-height: 42px !important;
    padding: 9px 16px !important;
    background: #162347 !important;
    border: 1px solid #30498a !important;
    color: #cbd5e1 !important;
    box-shadow: none !important;
  }
  .ig-btn-send {
    width: auto !important;
    flex: 1;
    margin: 0 !important;
    min-height: 42px !important;
    padding: 9px 16px !important;
    background: linear-gradient(135deg, #f58529, #dd2a7b, #8134af) !important;
    border: 1px solid #fbcfe8 !important;
    color: #ffffff !important;
    font-weight: 800 !important;
  }
  .ig-cfg-banner {
    display: grid;
    gap: 4px;
    padding: 12px 14px;
    border-radius: 12px;
    background: #0d1c3d;
    border: 1px solid #3452a3;
  }
  .ig-cfg-banner strong {
    font-size: 13.5px;
    color: #f9a8d4;
  }
  .ig-cfg-banner span {
    font-size: 12px;
    color: #cbd5e1;
    line-height: 1.5;
  }
  .ig-cfg-acts {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 12px;
  }
  .ig-cfg-acts button {
    flex: 1 1 170px;
    margin: 0 !important;
    min-height: 42px !important;
    font-size: 12.5px !important;
  }
  .ig-setup-guide {
    margin-top: 14px;
    padding: 12px 14px;
    border-radius: 12px;
    background: #081126;
    border: 1px solid #24386c;
    font-size: 12px;
    color: #cbd5e1;
    line-height: 1.65;
  }
  .ig-setup-guide b {
    color: #fde047;
  }
  .ig-setup-guide ol {
    margin: 8px 0 0;
    padding-left: 18px;
    display: grid;
    gap: 5px;
  }
  .ig-setup-guide code {
    background: #132145;
    color: #93c5fd;
    padding: 1px 5px;
    border-radius: 5px;
  }

  /* ===== Studio Berita Roblox & Konten IG (n8n) ===== */
  .admin-link-pill.studio-top-btn {
    background: linear-gradient(135deg, #1d4ed8, #2563eb);
    border-color: rgba(246, 196, 83, 0.55);
    color: #fff;
    font-weight: 700;
    box-shadow: 0 4px 14px rgba(37, 99, 235, 0.35);
  }
  .admin-link-pill.studio-top-btn:hover {
    background: linear-gradient(135deg, #2563eb, #3b82f6);
    border-color: #f6c453;
    color: #fff;
  }
  .studio-modal-box {
    max-width: 620px;
  }
  .studio-modal-head small {
    color: #f6c453 !important;
  }
  .studio-hero-banner {
    display: grid;
    gap: 4px;
    padding: 12px 14px;
    border-radius: 12px;
    background: linear-gradient(135deg, rgba(29, 78, 216, 0.24), rgba(15, 23, 42, 0.92));
    border: 1px solid rgba(59, 130, 246, 0.42);
    margin-bottom: 12px;
  }
  .studio-hero-banner strong {
    font-size: 13.5px;
    color: #f6c453;
  }
  .studio-hero-banner span {
    font-size: 12px;
    color: #cbd5e1;
    line-height: 1.5;
  }
  .studio-cards-grid {
    display: grid;
    gap: 10px;
  }
  .studio-action-card {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 13px 14px;
    border-radius: 13px;
    background: #0c1733;
    border: 1px solid #263f82;
    color: #f8fafc;
    text-decoration: none;
    transition: border-color 0.15s, background 0.15s, transform 0.12s;
  }
  .studio-action-card:hover {
    border-color: #60a5fa;
    background: #122249;
    transform: translateY(-1px);
  }
  .studio-action-card.is-primary {
    background: linear-gradient(135deg, rgba(29, 78, 216, 0.34), rgba(15, 28, 63, 0.95));
    border-color: rgba(59, 130, 246, 0.72);
  }
  .studio-action-card.is-gold {
    background: linear-gradient(135deg, rgba(246, 196, 83, 0.16), rgba(15, 28, 63, 0.95));
    border-color: rgba(246, 196, 83, 0.55);
  }
  .studio-action-card.is-drama {
    background: linear-gradient(135deg, rgba(168, 85, 247, 0.24), rgba(37, 99, 235, 0.2), rgba(15, 28, 63, 0.96));
    border-color: rgba(192, 132, 252, 0.65);
    width: 100%;
    text-align: left;
    cursor: pointer;
    font: inherit;
  }
  .studio-action-card.is-drama:hover {
    border-color: #f59e0b;
    box-shadow: 0 8px 24px rgba(168, 85, 247, 0.28);
  }
  .vs-modal-box {
    max-width: 720px;
  }
  .vs-tabs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin-bottom: 14px;
  }
  .vs-tab-btn {
    background: #0b1631;
    border: 1px solid #263f82;
    color: #cbd5e1;
    padding: 10px 8px;
    border-radius: 11px;
    font-size: 12.5px;
    font-weight: 800;
    cursor: pointer;
    transition: all 0.15s;
  }
  .vs-tab-btn.active {
    background: linear-gradient(135deg, #7c3aed, #2563eb);
    border-color: #c4b5fd;
    color: #fff;
    box-shadow: 0 6px 18px rgba(124, 58, 237, 0.35);
  }
  .vs-panel { display: none; }
  .vs-panel.active { display: block; }
  .vs-field-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  @media (max-width: 560px) {
    .vs-field-grid { grid-template-columns: 1fr; }
    .vs-tabs { grid-template-columns: 1fr; }
  }
  .vs-gen-btn {
    width: 100%;
    margin-top: 12px;
    padding: 13px 16px;
    border: none;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 900;
    cursor: pointer;
    color: #060a16;
    background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
    box-shadow: 0 8px 24px rgba(245, 158, 11, 0.35);
  }
  .vs-gen-btn:disabled { opacity: 0.55; cursor: wait; }
  .vs-prog-wrap {
    margin-top: 14px;
    background: #081229;
    border: 1px solid #2a468f;
    border-radius: 13px;
    padding: 13px 14px;
    display: none;
  }
  .vs-prog-bar-bg {
    width: 100%;
    height: 10px;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 999px;
    overflow: hidden;
    margin: 8px 0;
  }
  .vs-prog-bar-fill {
    height: 100%;
    width: 5%;
    border-radius: 999px;
    background: linear-gradient(90deg, #a855f7, #3b82f6, #fbbf24);
    transition: width 0.35s ease;
  }
  .vs-result-wrap {
    margin-top: 14px;
    background: #081229;
    border: 1.5px solid rgba(251, 191, 36, 0.5);
    border-radius: 14px;
    padding: 14px;
    display: none;
  }
  .vs-result-flex {
    display: grid;
    grid-template-columns: 230px 1fr;
    gap: 14px;
    align-items: start;
  }
  @media (max-width: 640px) {
    .vs-result-flex { grid-template-columns: 1fr; }
  }
  .vs-result-flex video {
    width: 100%;
    max-width: 250px;
    margin: 0 auto;
    display: block;
    border-radius: 14px;
    border: 2px solid rgba(251, 191, 36, 0.55);
    background: #000;
  }
  .vs-act-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
  }
  .vs-act-btn {
    padding: 9px 13px;
    border-radius: 10px;
    font-size: 12.5px;
    font-weight: 800;
    text-decoration: none;
    border: 1px solid transparent;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .vs-act-dl { background: #2563eb; color: #fff; }
  .vs-act-ig { background: linear-gradient(135deg, #e1306c, #c13584); color: #fff; }
  .vs-act-copy { background: #1e293b; color: #e2e8f0; border-color: #475569; }
  .vs-script-box {
    margin-top: 10px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(148, 163, 184, 0.22);
    border-radius: 10px;
    padding: 10px 12px;
    font-size: 12px;
    color: #cbd5e1;
    max-height: 170px;
    overflow-y: auto;
  }
  .vs-hist-list {
    margin-top: 14px;
    border-top: 1px solid rgba(148, 163, 184, 0.18);
    padding-top: 12px;
  }
  .vs-hist-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 9px;
    background: rgba(15, 23, 42, 0.72);
    border: 1px solid rgba(59, 130, 246, 0.25);
    margin-top: 6px;
    font-size: 12px;
  }
  .vs-hist-item button {
    padding: 5px 10px;
    font-size: 11.5px;
    border-radius: 8px;
    background: #1d4ed8;
    color: #fff;
    border: none;
    cursor: pointer;
    font-weight: 700;
  }
  .studio-card-ico {
    width: 42px;
    height: 42px;
    border-radius: 11px;
    display: grid;
    place-items: center;
    font-size: 20px;
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.12);
    flex-shrink: 0;
  }
  .studio-card-copy {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 2px;
  }
  .studio-card-copy strong {
    font-size: 13.5px;
    color: #fff;
  }
  .studio-card-copy small {
    font-size: 11.5px;
    color: #a9bbd9;
    line-height: 1.45;
  }
  .studio-card-arrow {
    font-size: 16px;
    font-weight: 800;
    color: #93c5fd;
    flex-shrink: 0;
  }
  .studio-preview-picker {
    margin-top: 14px;
    padding: 12px 14px;
    border-radius: 12px;
    background: #081126;
    border: 1px solid #24386c;
  }
  .studio-job-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 6px;
  }
  .studio-job-row input {
    flex: 1 1 210px;
    min-width: 0;
    font-size: 13px !important;
    padding: 10px 12px !important;
  }
  .studio-job-row button {
    width: auto !important;
    margin: 0 !important;
    min-height: 40px !important;
    padding: 8px 14px !important;
    font-size: 12.5px !important;
  }
  .studio-sample-chips {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    margin-top: 10px;
    font-size: 11.5px;
    color: #94a3b8;
  }
  .studio-chip-btn {
    width: auto !important;
    margin: 0 !important;
    min-height: 30px !important;
    padding: 5px 10px !important;
    font-size: 11.5px !important;
    border-radius: 999px !important;
    background: #132145 !important;
    border: 1px solid #2d4685 !important;
    color: #dbeafe !important;
    box-shadow: none !important;
  }
  .studio-chip-btn:hover {
    border-color: #f6c453 !important;
    color: #fff !important;
  }
  .studio-copy-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 12px;
  }
  .studio-copy-row button {
    flex: 1 1 180px;
    margin: 0 !important;
    min-height: 38px !important;
    padding: 8px 12px !important;
    font-size: 12px !important;
  }
  .studio-inline-box {
    padding: 13px 14px;
    border-radius: 13px;
    background: linear-gradient(135deg, rgba(29, 78, 216, 0.22), rgba(8, 16, 36, 0.94));
    border: 1px solid rgba(59, 130, 246, 0.45);
  }
  .studio-inline-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }
  .studio-inline-head strong {
    font-size: 13.5px;
    color: #f6c453;
  }
  .studio-inline-head span {
    font-size: 11.5px;
    color: #b8c7e4;
  }
  .studio-inline-head code {
    background: #132145;
    color: #93c5fd;
    padding: 1px 6px;
    border-radius: 5px;
  }
  .studio-inline-acts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 8px;
  }
  .studio-inline-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 40px;
    padding: 8px 12px;
    margin: 0 !important;
    width: 100%;
    border-radius: 10px;
    background: #142246;
    border: 1px solid #304b90;
    color: #e2e8f0;
    font-size: 12.5px;
    font-weight: 700;
    text-decoration: none;
    cursor: pointer;
    box-shadow: none !important;
    transition: border-color 0.15s, background 0.15s;
  }
  .studio-inline-btn:hover {
    border-color: #60a5fa;
    background: #1b2f60;
    color: #fff;
    transform: none;
  }
  .studio-inline-btn.is-primary {
    background: linear-gradient(135deg, #1d4ed8, #2563eb);
    border-color: rgba(147, 197, 253, 0.6);
    color: #fff;
  }
  .studio-inline-btn.is-gold {
    background: linear-gradient(135deg, #b45309, #d97706);
    border-color: rgba(253, 224, 71, 0.55);
    color: #fff;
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
