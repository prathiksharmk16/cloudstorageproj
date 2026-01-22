import { useEffect, useRef, useState } from "react";
import api from "./api";
import "./drive.css";

export default function Drive() {
  const [currentFolder, setCurrentFolder] = useState(null);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedFile, setSelectedFile] = useState(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [search, setSearch] = useState("");

  const [openFileMenu, setOpenFileMenu] = useState(null);
  const [openFolderMenu, setOpenFolderMenu] = useState(null);

  const [isDragging, setIsDragging] = useState(false);

  const menuRef = useRef(null);

  /* ================= CLOSE MENU ON OUTSIDE CLICK ================= */
  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenFileMenu(null);
        setOpenFolderMenu(null);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* ================= LOAD FOLDER ================= */
  async function loadFolder(folderId = null) {
    try {
      setLoading(true);

      let folder;
      if (!folderId) {
        folder = (await api.get("/folders/root")).data;
      } else {
        folder = (await api.get(`/folders/${folderId}`)).data.folder;
      }

      setCurrentFolder(folder);

      const [subRes, fileRes] = await Promise.all([
        api.get(`/folders/${folder.id}`),
        api.get(`/files?folderId=${folder.id}`)
      ]);

      setFolders(subRes.data.subfolders || []);
      setFiles(fileRes.data.files || []);
    } catch (err) {
      alert("Failed to load folder");
    } finally {
      setLoading(false);
    }
  }

  /* ================= NAV ================= */
  function goBack() {
    setOpenFileMenu(null);
    setOpenFolderMenu(null);

    if (!currentFolder?.parent_id) loadFolder();
    else loadFolder(currentFolder.parent_id);
  }

  /* ================= FILE OPS ================= */
  async function uploadFile() {
    if (!selectedFile || !currentFolder) return;
    const fd = new FormData();
    fd.append("file", selectedFile);
    fd.append("folderId", currentFolder.id);
    await api.post("/files/upload", fd);
    setSelectedFile(null);
    loadFolder(currentFolder.id);
  }

  async function downloadFile(id) {
    const res = await api.get(`/files/${id}/download`);
    window.open(res.data.url, "_blank");
    setOpenFileMenu(null);
  }

  async function deleteFile(id) {
    if (!confirm("Delete file?")) return;
    await api.delete(`/files/${id}`);
    setOpenFileMenu(null);
    loadFolder(currentFolder.id);
  }

  async function renameFile(id) {
    const name = prompt("New file name:");
    if (!name) return;
    await api.put(`/files/${id}/rename`, { name });
    setOpenFileMenu(null);
    loadFolder(currentFolder.id);
  }

  async function moveFile(id, folderId) {
    if (!folderId || folderId === currentFolder.id) return;
    await api.put(`/files/${id}/move`, { folderId });
    setOpenFileMenu(null);
    loadFolder(currentFolder.id);
  }

  async function shareFile(id) {
    const res = await api.post(`/files/${id}/share`);
    await navigator.clipboard.writeText(res.data.shareUrl);
    alert("Share link copied");
    setOpenFileMenu(null);
  }

  /* ================= FOLDER OPS ================= */
  async function createFolder() {
    if (!newFolderName.trim()) return;
    await api.post("/folders", {
      name: newFolderName,
      parentId: currentFolder?.id || null
    });
    setNewFolderName("");
    loadFolder(currentFolder.id);
  }

  async function renameFolder(id) {
    const name = prompt("New folder name:");
    if (!name) return;
    await api.put(`/folders/${id}/rename`, { name });
    setOpenFolderMenu(null);
    loadFolder(currentFolder.id);
  }

  async function deleteFolder(id) {
    if (!confirm("Delete folder and all contents?")) return;
    await api.delete(`/folders/${id}`);
    setOpenFolderMenu(null);
    loadFolder(currentFolder.parent_id || null);
  }

  /* ================= DRAG & DROP ================= */
  function handleDragOver(e) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave() {
    setIsDragging(false);
  }

  async function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    if (!currentFolder) return;

    const droppedFiles = Array.from(e.dataTransfer.files);
    for (const file of droppedFiles) {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folderId", currentFolder.id);
      await api.post("/files/upload", fd);
    }
    loadFolder(currentFolder.id);
  }

  useEffect(() => {
    loadFolder();
  }, []);

  if (loading) return <p>Loading...</p>;

  return (
    <div
      className="drive-layout"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* SIDEBAR */}
      <aside className="sidebar">
        <h2>Cloud</h2>
      </aside>

      {/* MAIN */}
      <main className="content">
        {/* TOP BAR */}
        <div className="topbar">
          <input
            className="search"
            placeholder="Search"
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setOpenFileMenu(null);
              setOpenFolderMenu(null);
            }}
          />

          <div className="profile">
            <img src="https://i.pravatar.cc/40" alt="profile" />
            <button
              onClick={() => {
                localStorage.removeItem("token");
                window.location.reload();
              }}
            >
              Logout
            </button>
          </div>
        </div>

        {/* HEADER */}
        <div className="header">
          <button onClick={goBack} disabled={!currentFolder?.parent_id}>
            ← Back
          </button>
          <h3>{currentFolder?.name}</h3>

          <div>
            <input
              placeholder="New folder"
              value={newFolderName}
              onChange={e => setNewFolderName(e.target.value)}
            />
            <button onClick={createFolder}>+ New Folder</button>
          </div>
        </div>

        {isDragging && <div className="drop-zone">Drop files to upload</div>}

        {/* LIST */}
        <div className="list">
          {folders
            .filter(f => f.name.toLowerCase().includes(search.toLowerCase()))
            .map(f => (
              <div key={f.id} className="row">
                <span onClick={() => loadFolder(f.id)}>📁 {f.name}</span>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenFolderMenu(f.id);
                    setOpenFileMenu(null);
                  }}
                >
                  ⋮
                </button>

                {openFolderMenu === f.id && (
                  <div className="menu" ref={menuRef}>
                    <div onClick={() => loadFolder(f.id)}>Open</div>
                    <div onClick={() => renameFolder(f.id)}>Rename</div>
                    <div onClick={() => deleteFolder(f.id)}>Delete</div>
                  </div>
                )}
              </div>
            ))}

          {files
            .filter(f => f.name.toLowerCase().includes(search.toLowerCase()))
            .map(file => (
              <div key={file.id} className="row">
                <span>📄 {file.name}</span>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenFileMenu(file.id);
                    setOpenFolderMenu(null);
                  }}
                >
                  ⋮
                </button>

                {openFileMenu === file.id && (
                  <div className="menu" ref={menuRef}>
                    <div onClick={() => downloadFile(file.id)}>Download</div>
                    <div onClick={() => shareFile(file.id)}>Share</div>
                    <div onClick={() => renameFile(file.id)}>Rename</div>
                    <div onClick={() => deleteFile(file.id)}>Delete</div>
                    <select onChange={e => moveFile(file.id, e.target.value)}>
                      <option value="">Move to…</option>
                      {folders.map(f => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            ))}
        </div>
      </main>
    </div>
  );
}
