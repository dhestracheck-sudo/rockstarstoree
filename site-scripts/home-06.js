/* tombol kembali HP = kembali di web: tutup popup dulu, bukan close web */
(function backTrap(){
  function openLayers(){
    const L = [];
    ["detailModal", "serverModal", "cartModal", "wishModal", "waChannelModal"].forEach(function(id){
      try { const el = document.getElementById(id); if(el && (el.style.display === "block" || el.style.display === "flex")) L.push(id); } catch(e){}
    });
    try { if(document.getElementById("checkoutModal")) L.push("checkoutModal"); } catch(e){}
    return L;
  }
  function closeLayer(id){
    try {
      if(id === "checkoutModal"){ closeCheckoutPreview(); return; }
      if(id === "waChannelModal" && typeof window.closeWaChannelModal === "function"){ window.closeWaChannelModal(); return; }
      if(id === "detailModal"){
        const lb = document.getElementById("detailLightbox");
        if(lb && lb.style.display === "flex" && typeof window.closeDetailLightbox === "function"){
          window.closeDetailLightbox();
          return;
        }
        const db = document.getElementById("detailBox");
        if(db && db.classList.contains("desc-open") && typeof window.toggleDetailDescSheet === "function"){
          window.toggleDetailDescSheet(false);
          return;
        }
      }
      const el = document.getElementById(id);
      if(el) el.style.display = "none";
      if(id === "detailModal"){
        try { const db = document.getElementById("detailBox"); if(db) db.classList.remove("desc-open"); } catch(e){}
        detailCur = null;
      }
    } catch(e){}
  }
  try { history.pushState({ rs: 1 }, ""); } catch(e){}
  window.addEventListener("popstate", function(){
    const L = openLayers();
    if(L.length){
      closeLayer(L[L.length - 1]);
      try { history.pushState({ rs: 1 }, ""); } catch(e){}
    }
  });
})();
