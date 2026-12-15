---
title: "[BOJ 3977] 축구 전술 - Java / Kotlin (SCC 강한 연결 요소 & 진입차수 0 판별)"
date: "2021-11-25"
category: "PS/BOJ"
tags: ["BOJ","SCC","강한 연결 요소","타잔","위상 정렬","Java","Kotlin"]
summary: "모든 구역에 도달할 수 있는 시작 구역을 찾기 위해, SCC 압축 후 진입차수(in-degree)가 0인 컴포넌트가 유일한지 판별하는 문제"
---

## 1. 문제 개요 및 조건 분석

| 항목 | 내용 |
| :--- | :--- |
| **문제 이름** | 축구 전술 (백준 3977번 / 플래티넘 4) |
| **플랫폼 / 난이도** | 백준 (플래티넘 4, 3977번) |
| **문제 링크** | [백준 3977번](https://www.acmicpc.net/problem/3977) |
| **제한 사항** | 시간 제한 1초, 메모리 제한 128MB |
| **입력 조건** | 테스트 케이스 수, 각 케이스마다 구역 수 $N \le 100,000$, 패스 경로 $M \le 100,000$ |
| **핵심 규칙** | 모든 구역에 도달할 수 있는 시작 구역들을 찾아 오름차순 출력. 불가능할 경우 `Confused` 출력 |

---

## 2. 접근 아이디어: SCC(강한 연결 요소) & 진입차수(in-degree) 0 판별

### 문제의 본질
- 어떤 구역에서 시작하여 다른 모든 구역에 도달하려면, 그래프를 컴포넌트로 축약했을 때 **"모든 다른 컴포넌트의 조상이 되는 유일한 루트 컴포넌트"**가 존재해야 합니다.
- 유향 그래프에 사이클이 있을 수 있으므로 먼저 **Tarjan 알고리즘**으로 SCC(강한 연결 요소)를 묶어 DAG로 만듭니다.

### 핵심 판별 로직
1. SCC 압축 그래프에서 **진입차수(in-degree)가 0인 SCC**를 찾습니다.
2. 만약 **진입차수가 0인 SCC가 2개 이상**이라면:
   - 두 개 이상의 서로 다른 독립적인 시작점이 존재하므로, 그 어떤 곳에서 시작해도 다른 쪽 시작점 영역으로 갈 수 없습니다. 따라서 **`Confused`**를 출력합니다.
3. 만약 **진입차수가 0인 SCC가 정확히 1개**라면:
   - 해당 SCC에 속한 모든 원래 정점들을 오름차순으로 출력합니다. (이 SCC 내부의 모든 정점은 서로 자유롭게 왕래 가능하며, 그래프의 유일한 시작점이므로 다른 모든 구역에 도달 가능)

---

## 3. 풀이 코드 (Java / Kotlin)

### Java (Stream API)

```java
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.StringTokenizer;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class Main {
    static int n, m;
    static List<List<Integer>> adj;
    static int[] order, sccId;
    static boolean[] finished;
    static Deque<Integer> stack;
    static int timer, sccCount;

    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int tc = Integer.parseInt(br.readLine().trim());
        StringBuilder sb = new StringBuilder();

        while (tc-- > 0) {
            String line = br.readLine();
            while (line != null && line.trim().isEmpty()) {
                line = br.readLine();
            }
            if (line == null) break;

            StringTokenizer st = new StringTokenizer(line);
            n = Integer.parseInt(st.nextToken());
            m = Integer.parseInt(st.nextToken());

            adj = IntStream.range(0, n)
                    .mapToObj(i -> new ArrayList<Integer>())
                    .collect(Collectors.toList());

            for (int i = 0; i < m; i++) {
                st = new StringTokenizer(br.readLine());
                int u = Integer.parseInt(st.nextToken());
                int v = Integer.parseInt(st.nextToken());
                adj.get(u).add(v);
            }

            order = new int[n];
            sccId = new int[n];
            finished = new boolean[n];
            stack = new ArrayDeque<>();
            timer = 1;
            sccCount = 0;

            // 1. Tarjan 알고리즘 수행
            for (int i = 0; i < n; i++) {
                if (order[i] == 0) dfs(i);
            }

            // 2. SCC 그래프 진입차수(in-degree) 계산
            int[] inDegree = new int[sccCount + 1];
            for (int u = 0; u < n; u++) {
                for (int v : adj.get(u)) {
                    if (sccId[u] != sccId[v]) {
                        inDegree[sccId[v]]++;
                    }
                }
            }

            // 3. in-degree가 0인 SCC 수집
            List<Integer> zeroInSccs = IntStream.rangeClosed(1, sccCount)
                    .filter(i -> inDegree[i] == 0)
                    .boxed()
                    .collect(Collectors.toList());

            // 4. 결과 판정
            if (zeroInSccs.size() != 1) {
                sb.append("Confused\n");
            } else {
                int targetScc = zeroInSccs.get(0);
                IntStream.range(0, n)
                        .filter(i -> sccId[i] == targetScc)
                        .forEach(i -> sb.append(i).append("\n"));
            }
            sb.append("\n");
        }

        System.out.print(sb);
    }

    static int dfs(int u) {
        order[u] = timer++;
        stack.push(u);
        int parent = order[u];

        for (int v : adj.get(u)) {
            if (order[v] == 0) parent = Math.min(parent, dfs(v));
            else if (!finished[v]) parent = Math.min(parent, order[v]);
        }

        if (parent == order[u]) {
            sccCount++;
            while (true) {
                int node = stack.pop();
                finished[node] = true;
                sccId[node] = sccCount;
                if (node == u) break;
            }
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
    val tc = br.readLine().trim().toInt()
    val sb = StringBuilder()

    repeat(tc) {
        var line = br.readLine()
        while (line != null && line.trim().isEmpty()) {
            line = br.readLine()
        }
        if (line == null) return@repeat

        var st = StringTokenizer(line)
        val n = st.nextToken().toInt()
        val m = st.nextToken().toInt()

        val adj = Array(n) { mutableListOf<Int>() }
        repeat(m) {
            st = StringTokenizer(br.readLine())
            val u = st.nextToken().toInt()
            val v = st.nextToken().toInt()
            adj[u].add(v)
        }

        val order = IntArray(n)
        val sccId = IntArray(n)
        val finished = BooleanArray(n)
        val stack = ArrayDeque<Int>()
        var timer = 1
        var sccCount = 0

        fun dfs(u: Int): Int {
            order[u] = timer++
            stack.addLast(u)
            var parent = order[u]

            for (v in adj[u]) {
                if (order[v] == 0) {
                    parent = min(parent, dfs(v))
                } else if (!finished[v]) {
                    parent = min(parent, order[v])
                }
            }

            if (parent == order[u]) {
                sccCount++
                while (true) {
                    val node = stack.removeLast()
                    finished[node] = true
                    sccId[node] = sccCount
                    if (node == u) break
                }
            }
            return parent
        }

        for (i in 0 until n) {
            if (order[i] == 0) dfs(i)
        }

        val inDegree = IntArray(sccCount + 1)
        for (u in 0 until n) {
            for (v in adj[u]) {
                if (sccId[u] != sccId[v]) {
                    inDegree[sccId[v]]++
                }
            }
        }

        val zeroInSccs = (1..sccCount).filter { inDegree[it] == 0 }
        if (zeroInSccs.size != 1) {
            sb.append("Confused\n")
        } else {
            val targetScc = zeroInSccs[0]
            for (i in 0 until n) {
                if (sccId[i] == targetScc) {
                    sb.append(i).append('\n')
                }
            }
        }
        sb.append('\n')
    }

    print(sb)
}
```

---

## 4. 복잡도 분석

- **시간 복잡도**: $O(V + E)$ — 테스트케이스당 Tarjan 알고리즘 $O(V + E)$ + 진입차수 계산 $O(V + E)$. $N, M \le 100,000$이므로 1초 이내에 빠르게 통과.
- **공간 복잡도**: $O(V + E)$ — 그래프 인접 리스트 및 SCC 배열.

---

## 5. 채점 결과 및 통과 인증

![채점 결과](/images/posts/boj-3977-soccer-tactics/result.png)
