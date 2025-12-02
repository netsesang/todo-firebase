// Firebase SDK import & 초기화
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  set,
  update,
  remove,
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyB0ZP-pY_LWiJBiza3yUEoSle47N3lXXf0",
  authDomain: "todo-backend-fe4d6.firebaseapp.com",
  projectId: "todo-backend-fe4d6",
  storageBucket: "todo-backend-fe4d6.firebasestorage.app",
  messagingSenderId: "27540453878",
  appId: "1:27540453878:web:06731e21b819674e282fd7",
  databaseURL: "https://todo-backend-fe4d6-default-rtdb.firebaseio.com/"
};

// Firebase 앱 초기화 (필요하면 app 객체를 다른 Firebase 서비스에서 사용)
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// 로컬스토리지 키
const STORAGE_KEY = "todo-app-v1";

const todoInput = document.getElementById("todoInput");
const addBtn = document.getElementById("addBtn");
const todoList = document.getElementById("todoList");
const emptyText = document.getElementById("emptyText");
const todayText = document.getElementById("todayText");

let todos = []; // { id, text, completed }

// 오늘 날짜 표시
(function setToday() {
  const today = new Date();
  const options = { year: "numeric", month: "short", day: "numeric", weekday: "short" };
  todayText.textContent = today.toLocaleDateString("ko-KR", options);
})();

// 로컬스토리지 저장 / 불러오기
function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch (e) {
    console.error("Failed to load todos", e);
    return [];
  }
}

function updateEmptyState() {
  emptyText.style.display = todos.length === 0 ? "block" : "none";
}

// DOM 렌더링
function renderTodos() {
  todoList.innerHTML = "";
  todos.forEach((todo) => {
    const li = createTodoItem(todo);
    todoList.prepend(li); // 최근 것이 위로
  });
  updateEmptyState();
}

function createTodoItem(todo) {
  const li = document.createElement("li");
  li.className = "todo-item";
  li.dataset.id = String(todo.id);

  const left = document.createElement("div");
  left.className = "todo-left";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "todo-checkbox";
  checkbox.checked = !!todo.completed;

  const span = document.createElement("span");
  span.className = "todo-text";
  span.textContent = todo.text;
  if (todo.completed) {
    span.classList.add("completed");
  }

  left.appendChild(checkbox);
  left.appendChild(span);

  const actions = document.createElement("div");
  actions.className = "todo-actions";

  const editBtn = document.createElement("button");
  editBtn.className = "btn-edit";
  editBtn.textContent = "수정";

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "btn-delete";
  deleteBtn.textContent = "삭제";

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  li.appendChild(left);
  li.appendChild(actions);

  // 완료 체크
  checkbox.addEventListener("change", () => {
    const id = todo.id;
    const target = todos.find((t) => t.id === id);
    if (!target) return;
    target.completed = checkbox.checked;
    if (checkbox.checked) {
      span.classList.add("completed");
    } else {
      span.classList.remove("completed");
    }
    saveTodos();

    // Firebase에도 완료 여부 반영
    try {
      const todoRef = ref(db, "todos/" + todo.id);
      update(todoRef, { completed: checkbox.checked });
    } catch (error) {
      console.error("Firebase에 완료 상태를 업데이트하는 중 오류가 발생했습니다.", error);
    }
  });

  // 삭제
  deleteBtn.addEventListener("click", async () => {
    if (confirm("이 할 일을 삭제할까요?")) {
      try {
        const todoRef = ref(db, "todos/" + todo.id);
        await remove(todoRef);
      } catch (error) {
        console.error("Firebase에서 할 일을 삭제하는 중 오류가 발생했습니다.", error);
      }

      todos = todos.filter((t) => t.id !== todo.id);
      saveTodos();
      renderTodos();
    }
  });

  // 수정
  editBtn.addEventListener("click", () => {
    startEdit(li, todo);
  });

  return li;
}

function startEdit(li, todo) {
  const left = li.querySelector(".todo-left");
  const actions = li.querySelector(".todo-actions");
  const oldSpan = li.querySelector(".todo-text");
  const checkbox = li.querySelector(".todo-checkbox");

  const currentText = todo.text;

  // 편집 input 생성
  const input = document.createElement("input");
  input.type = "text";
  input.value = currentText;
  input.className = "edit-input";

  left.replaceChild(input, oldSpan);

  actions.innerHTML = "";

  const saveBtn = document.createElement("button");
  saveBtn.className = "btn-save";
  saveBtn.textContent = "저장";

  const cancelBtn = document.createElement("button");
  cancelBtn.className = "btn-cancel";
  cancelBtn.textContent = "취소";

  actions.appendChild(saveBtn);
  actions.appendChild(cancelBtn);

  input.focus();
  input.select();

  async function finishEdit(isSave) {
    const newText = input.value.trim();
    if (isSave) {
      if (newText === "") {
        alert("내용이 비어 있습니다.");
        input.focus();
        return;
      }
      todo.text = newText;

      // Firebase에 텍스트 수정 반영
      try {
        const todoRef = ref(db, "todos/" + todo.id);
        await update(todoRef, { text: newText });
      } catch (error) {
        console.error("Firebase에서 할 일을 수정하는 중 오류가 발생했습니다.", error);
      }
      // span 다시 생성
      const newSpan = document.createElement("span");
      newSpan.className = "todo-text";
      newSpan.textContent = newText;
      if (todo.completed) {
        newSpan.classList.add("completed");
      }
      left.replaceChild(newSpan, input);

      // 버튼 다시 생성
      actions.innerHTML = "";

      const editBtn = document.createElement("button");
      editBtn.className = "btn-edit";
      editBtn.textContent = "수정";

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "btn-delete";
      deleteBtn.textContent = "삭제";

      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);

      // 이벤트 재연결
      editBtn.addEventListener("click", () => {
        startEdit(li, todo);
      });

      deleteBtn.addEventListener("click", async () => {
        if (confirm("이 할 일을 삭제할까요?")) {
          try {
            const todoRef = ref(db, "todos/" + todo.id);
            await remove(todoRef);
          } catch (error) {
            console.error("Firebase에서 할 일을 삭제하는 중 오류가 발생했습니다.", error);
          }

          todos = todos.filter((t) => t.id !== todo.id);
          saveTodos();
          renderTodos();
        }
      });

      checkbox.addEventListener("change", () => {
        const target = todos.find((t) => t.id === todo.id);
        if (!target) return;
        target.completed = checkbox.checked;
        if (checkbox.checked) {
          newSpan.classList.add("completed");
        } else {
          newSpan.classList.remove("completed");
        }
        saveTodos();
      });

      saveTodos();
    } else {
      // 취소: 원래 텍스트로 복구 (전체 다시 렌더)
      renderTodos();
    }
  }

  saveBtn.addEventListener("click", () => finishEdit(true));
  cancelBtn.addEventListener("click", () => finishEdit(false));

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      finishEdit(true);
    } else if (e.key === "Escape") {
      finishEdit(false);
    }
  });
}

async function addTodo() {
  const text = todoInput.value.trim();
  if (text === "") {
    alert("할 일을 입력해주세요.");
    todoInput.focus();
    return;
  }

  try {
    // Firebase Realtime Database에 새 할 일 저장
    const todosRef = ref(db, "todos");
    const newTodoRef = push(todosRef);

    const newTodo = {
      id: newTodoRef.key, // Firebase에서 생성된 고유 키 사용
      text,
      completed: false,
      createdAt: Date.now(),
    };

    await set(newTodoRef, newTodo);

    // 로컬 상태와 화면도 함께 업데이트 (지금까지 하던 방식 유지)
    todos.unshift(newTodo);
    saveTodos();
    renderTodos();

    todoInput.value = "";
    todoInput.focus();
  } catch (error) {
    console.error("Firebase에 할 일을 저장하는 중 오류가 발생했습니다.", error);
    alert("할 일을 저장하는 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.");
  }
}

addBtn.addEventListener("click", addTodo);

todoInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    addTodo();
  }
});

// 초기 로드: 저장된 할 일 불러오기
todos = loadTodos();
renderTodos();


