---
title: "[BOJ 2150] Strongly Connected Component - Java / Kotlin (Kosaraju & Tarjan SCC 기초)"
date: "2021-10-08"
category: "PS/BOJ"
tags: ["BOJ","SCC","강한연결요소","Kosaraju","Tarjan","Java","Kotlin"]
summary: "방향 그래프에서 상호 도달 가능한 정점들의 집합인 SCC(강한 연결 요소)를 코사라주 또는 타잔 알고리즘을 통해 O(V+E)로 분리하고 정렬 출력하는 기본 풀이"
---

## 1. 문제 개요 및 조건 분석

| 항목 | 내용 |
| :--- | :--- |
| **문제 이름** | Strongly Connected Component (백준 2150번 / 플래티넘 5) |
| **플랫폼 / 난이도** | 백준 (플래티넘 5, 2150번) |
| **문제 링크** | [백준 2150번](https://www.acmicpc.net/problem/2150) |
| **제한 사항** | 시간 제한 2초, 메모리 제한 128MB |
| **입력 조건** | 정점 수 $V \le 10,000$, 간선 수 $E \le 100,000$ (방향 그래프) |
| **핵심 규칙** | 그래프의 모든 **SCC(강한 연결 요소)**를 구하고, 각 컴포넌트 내부 정점 오름차순 및 컴포넌트의 첫 번째 정점 오름차순으로 정렬 출력 |

---

## 2. 접근 아이디어: Tarjan SCC 분리 알고리즘

### 강한 연결 요소 (Strongly Connected Component)
- 유향 그래프에서 두 정점 $u, v$ 사이에 양방향으로 경로가 존재하는 극대 부분 그래프입니다.
- **Tarjan 알고리즘**:
  - DFS 순회 방문 순서(`order[u]`)를 기록하고 스택에 정점을 푸시합니다.
  - 인접한 정점들을 탐색하며 서브트리에서 도달 가능한 가장 높은 조상 순서 `low`를 계산합니다.
  - `low == order[u]`인 지점이 SCC의 루트이므로, 스택에서 $u$가 나올 때까지 pop하여 하나의 SCC 그룹을 생성합니다.

---

## 3. 풀이 코드 (Java / Kotlin)

### Java (Stream API)

```java
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Deque;
import java.util.List;
import java.util.StringTokenizer;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class Main {
    static int v, e;
    static List<List<Integer>> adj;
    static int[] order;
    static boolean[] finished;
    static final Deque<Integer> stack = new ArrayDeque<>();
    static int timer = 1;
    static final List<List<Integer>> sccList = new ArrayList<>();

    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());

        v = Integer.parseInt(st.nextToken());
        e = Integer.parseInt(st.nextToken());

        adj = IntStream.rangeClosed(0, v)
                .mapToObj(i -> new ArrayList<Integer>())
                .collect(Collectors.toList());

        for (int i = 0; i < e; i++) {
            st = new StringTokenizer(br.readLine());
            int a = Integer.parseInt(st.nextToken());
            int b = Integer.parseInt(st.nextToken());
            adj.get(a).add(b);
        }

        order = new int[v + 1];
        finished = new boolean[v + 1];

        for (int i = 1; i <= v; i++) {
            if (order[i] == 0) dfs(i);
        }

        // 각 SCC 내부 정점 오름차순 정렬 후 첫 번째 원소 기준 그룹 정렬
        sccList.forEach(Collections::sort);
        sccList.sort(Comparator.comparingInt(comp -> comp.get(0)));

        StringBuilder sb = new StringBuilder();
        sb.append(sccList.size()).append('\n');
        sb.append(
                sccList.stream()
                        .map(comp -> comp.stream()
                                .map(String::valueOf)
                                .collect(Collectors.joining(" ")) + " -1")
                        .collect(Collectors.joining("\n"))
        );

        System.out.println(sb);
    }

    static int dfs(int u) {
        order[u] = timer++;
        stack.push(u);
        int parent = order[u];

        for (int next : adj.get(u)) {
            if (order[next] == 0) {
                parent = Math.min(parent, dfs(next));
            } else if (!finished[next]) {
                parent = Math.min(parent, order[next]);
            }
        }

        if (parent == order[u]) {
            List<Integer> component = new ArrayList<>();
            while (true) {
                int node = stack.pop();
                finished[node] = true;
                component.add(node);
                if (node == u) break;
            }
            sccList.add(component);
        }

        return parent;
    }
}
```

### Kotlin

```kotlin
import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.StringTokenizer
import kotlin.math.min

fun main() {
    val br = BufferedReader(InputStreamReader(System.`in`))
    val firstSt = StringTokenizer(br.readLine())
    val v = firstSt.nextToken().toInt()
    val e = firstSt.nextToken().toInt()

    val adj = List(v + 1) { mutableListOf<Int>() }
    repeat(e) {
        val st = StringTokenizer(br.readLine())
        val a = st.nextToken().toInt()
        val b = st.nextToken().toInt()
        adj[a].add(b)
    }

    val order = IntArray(v + 1)
    val finished = BooleanArray(v + 1)
    val stack = ArrayDeque<Int>()
    var timer = 1
    val sccList = mutableListOf<MutableList<Int>>()

    fun dfs(u: Int): Int {
        order[u] = timer++
        stack.addLast(u)
        var parent = order[u]

        for (next in adj[u]) {
            parent = when {
                order[next] == 0 -> min(parent, dfs(next))
                !finished[next] -> min(parent, order[next])
                else -> parent
            }
        }

        if (parent == order[u]) {
            val component = mutableListOf<Int>()
            while (true) {
                val node = stack.removeLast()
                finished[node] = true
                component.add(node)
                if (node == u) break
            }
            sccList.add(component)
        }

        return parent
    }

    for (i in 1..v) {
        if (order[i] == 0) dfs(i)
    }

    sccList.forEach { it.sort() }
    sccList.sortBy { it[0] }

    val sb = StringBuilder()
    sb.appendLine(sccList.size)
    for (comp in sccList) {
        sb.appendLine(comp.joinToString(" ") + " -1")
    }
    print(sb)
}
```

---

## 4. 복잡도 분석

- **시간 복잡도**: $O(V + E)$ — DFS 1회 순회로 모든 SCC 추출 후 정렬 $O(V \log V)$. 0.3초 이내에 매우 안정적으로 완료.
- **공간 복잡도**: $O(V + E)$ — 인접 리스트 및 스택.

---

## 5. 채점 결과 및 통과 인증

![채점 결과](/images/posts/boj-2150-strongly-connected-component/result.png)
