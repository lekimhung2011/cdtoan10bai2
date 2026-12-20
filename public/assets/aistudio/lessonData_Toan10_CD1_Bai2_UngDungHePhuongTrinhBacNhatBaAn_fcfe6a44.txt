// =====================================================================
// GÓI NỘI DUNG SONG NGỮ – TOÁN 10 (KNTT) – CHUYÊN ĐỀ 1 – BÀI 2: ỨNG DỤNG CỦA HỆ PHƯƠNG TRÌNH BẬC NHẤT BA ẨN
// Chuyên đề học tập Toán 10 · SGK trang 15–22 (số trang in ở chân trang)
// Mọi chuỗi có dạng { vi, en }. Công thức LaTeX trong $...$ (nội tuyến) hoặc $$...$$ (khối).
// Dùng String.raw nên chỉ cần MỘT dấu gạch chéo ngược: \dfrac, \mathbb{R}, \left\{ ...
// Dấu phẩy thập phân tiếng Việt viết 0{,}03 (để KaTeX không chèn khoảng trắng); tiếng Anh viết 0.03.
// Không dùng ký hiệu đô-la liền sau bằng dấu ngoặc nhọn mở trong chuỗi. Xuống dòng thật = tách bước / dòng.
// Phiên âm IPA trong GLOSSARY KHÔNG dùng ký tự tổ hợp (combining) để không lỗi font trên điện thoại.
// Hệ phương trình được dựng bằng hàm sv(...) / se(...) / svr(...) ở ngay bên dưới (đã có sẵn trong file này).
// =====================================================================

export type Bi = { vi: string; en: string };
const r = String.raw;
const T = (vi: string, en: string): Bi => ({ vi, en });

export type Level = 'basic' | 'standard' | 'advanced'; // Cơ bản / Chuẩn / Nâng cao
export type Curve = { expr: string; from: number; to: number; openFrom?: boolean; openTo?: boolean };
export type Plot = { title: Bi; xRange: [number, number]; yRange: [number, number]; curves: Curve[] };

// ---------------------------------------------------------------------
// HÀM DỰNG HỆ PHƯƠNG TRÌNH (KaTeX, dạng array, thẳng cột theo ẩn)
//  - rows: mỗi hàng là [a, b, c, d] ứng với a·x + b·y + c·z = d (số hoặc chuỗi như '0,03').
//  - Hệ số 0 → bỏ trống ô (dạng tam giác / hình thang nhìn rõ). Hệ số ±1 → không viết số 1.
//  - Dấu phẩy thập phân: tiếng Việt 0{,}03; tiếng Anh 0.03.
//  - sv(rows, vars?): khối $$...$$ tiếng Việt · se(rows, vars?): tiếng Anh (vars: tên ẩn, mặc định x, y, z; ví dụ ['I_1','I_2','I_3']) · svr(lines): hệ viết tay (mỗi dòng một phương trình)
// ---------------------------------------------------------------------
export type Cell = number | string;
const _val = (c: Cell): number => (typeof c === 'number' ? c : parseFloat(String(c).replace(',', '.')));
const _abs = (c: Cell, lang: 'vi' | 'en'): string => {
  const s = String(c).replace(/^[-+\u2212]/, '');
  return lang === 'vi' ? s.replace(/[.,]/g, '{,}') : s.replace(',', '.');
};
const sysTex = (rows: Cell[][], lang: 'vi' | 'en', vars: string[] = ['x', 'y', 'z']): string => {
  const body = rows.map((row) => {
    const cells: string[] = [];
    let first = true;
    for (let j = 0; j < 3; j++) {
      const v = _val(row[j]);
      let cell = '';
      if (v !== 0) {
        const a = _abs(row[j], lang);
        const term = (a === '1' ? '' : a) + vars[j];
        const neg = v < 0;
        cell = first ? (neg ? '-' : '') + term : '{}' + (neg ? '-' : '+') + term;
        first = false;
      }
      cells.push((j > 0 ? '\\mkern-6mu ' : '') + cell);
    }
    if (first) cells[0] = '0';
    const d = _val(row[3]);
    cells.push('\\mkern-6mu =');
    cells.push((d < 0 ? '-' : '') + _abs(row[3], lang));
    return cells.join(' & ');
  });
  return '\\left\\{\\begin{array}{rrrcr} ' + body.join(' \\\\ ') + ' \\end{array}\\right.';
};
const sv = (rows: Cell[][], vars?: string[]): string => '$$' + sysTex(rows, 'vi', vars) + '$$';
const se = (rows: Cell[][], vars?: string[]): string => '$$' + sysTex(rows, 'en', vars) + '$$';
const svr = (lines: string[]): string => '$$\\left\\{\\begin{array}{l} ' + lines.join(' \\\\ ') + ' \\end{array}\\right.$$';
// Dãy phím máy tính: K('MODE','5','2','(-)','2','=') → các phím trong khung
const K = (...ks: string[]): string =>
  ks.map((k) => '$\\boxed{' + (k === 'MODE' ? '\\text{MODE}' : k) + '}$').join(' ');

// ---------------------------------------------------------------------
// 0. THÔNG TIN BÀI HỌC
// ---------------------------------------------------------------------
export const LESSON_META = {
  id: 'toan10-cd1-bai2-ung-dung-he-phuong-trinh-bac-nhat-ba-an',
  title: T('Bài 2: Ứng dụng của hệ phương trình bậc nhất ba ẩn', 'Lesson 2: Applications of Systems of Linear Equations in Three Unknowns'),
  chapter: T('Chuyên đề 1. Hệ phương trình bậc nhất ba ẩn', 'Topic 1. Systems of Linear Equations in Three Unknowns'),
  book: T(
    'Toán 10 – Chuyên đề học tập – Kết nối tri thức với cuộc sống · Trang 15–22',
    'Grade 10 Mathematics – Study Topics – Knowledge Connects with Life · Pages 15–22'
  ),
  pageRange: [15, 22] as [number, number],
  terms: [
    T('Hàm cung', 'Supply function'),
    T('Hàm cầu', 'Demand function'),
    T('Cân bằng cung – cầu', 'Supply–demand equilibrium'),
  ],
  skills: [
    T('Vận dụng hệ phương trình bậc nhất ba ẩn vào giải một số bài toán vật lí, hoá học và sinh học.', 'Apply systems of linear equations in three unknowns to solve some physics, chemistry and biology problems.'),
    T('Vận dụng hệ phương trình bậc nhất ba ẩn để giải quyết một số vấn đề thực tiễn cuộc sống.', 'Apply systems of linear equations in three unknowns to solve some real-life problems.'),
  ],
  openingQuestion: T(
    r`Bài toán sản xuất gà giống. Trong trang trại sản xuất gà giống, việc lựa chọn tỉ lệ giữa gà trống và gà mái rất quan trọng. Nếu quá nhiều gà trống thì không hiệu quả kinh tế, nếu ít gà trống quá thì ảnh hưởng đến hiệu quả sản xuất gà giống. Các nghiên cứu chỉ ra rằng tỉ lệ giữa gà trống và gà mái để sản xuất gà giống hiệu quả nhất là $1 : 10{,}5$. Một đàn gà trưởng thành có tổng số $3\,000$ con, trong đó tỉ lệ giữa gà trống và gà mái là $5 : 3$. Cần chuyển bao nhiêu gà trống cho mục đích nuôi lấy thịt để hiệu quả cao nhất?`,
    r`The breeding chicken problem. On a farm producing breeding chickens, choosing the ratio of roosters to hens is very important. Too many roosters is not economical, while too few roosters hurts the efficiency of breeding. Studies show that the most efficient rooster-to-hen ratio for producing breeding chickens is $1 : 10.5$. A flock of adult chickens has a total of $3{,}000$ birds, with a rooster-to-hen ratio of $5 : 3$. How many roosters must be moved to meat production to get the highest efficiency?`
  ),
};

// ---------------------------------------------------------------------
// 1. CHUỖI GIAO DIỆN (không cần AI dịch)
// ---------------------------------------------------------------------
export const UI_STRINGS: Record<string, Bi> = {
  appTitle: T('Trợ lý học Toán 10 – Ứng dụng của hệ phương trình bậc nhất ba ẩn', 'Grade 10 Math Assistant – Applications of Linear Systems in Three Unknowns'),
  tab1: T('Lý thuyết', 'Theory'),
  tab2: T('Phòng thí nghiệm', 'Solver Lab'),
  tab3: T('SGK tương tác', 'Interactive Textbook'),
  tab4: T('Luyện tập', 'Practice'),
  tab5: T('Gia sư AI', 'AI Tutor'),
  formulaSheet: T('Công thức cần nhớ', 'Key Formulas'),
  glossary: T('Bảng tra từ vựng', 'Glossary'),
  hint: T('Gợi ý từng bước', 'Step-by-step hint'),
  nextHint: T('Gợi ý tiếp', 'Next hint'),
  solution: T('Lời giải chi tiết', 'Full solution'),
  listenProblem: T('Nghe đề', 'Listen to problem'),
  listenSolution: T('Nghe lời giải', 'Listen to solution'),
  stop: T('Dừng', 'Stop'),
  readToCheck: T('Đọc để kiểm tra', 'Read to check'),
  listen: T('Nghe', 'Listen'),
  submit: T('Chấm điểm', 'Check answers'),
  retry: T('Làm lại', 'Try again'),
  correct: T('Chính xác!', 'Correct!'),
  wrong: T('Chưa đúng', 'Not quite'),
  true_: T('Đúng', 'True'),
  false_: T('Sai', 'False'),
  yourAnswer: T('Nhập đáp số', 'Type your answer'),
  pitfall: T('Mẹo tránh bẫy', 'Watch out'),
  simple: T('Hiểu nhanh', 'Quick idea'),
  page: T('Trang', 'Page'),
  level_basic: T('Cơ bản', 'Basic'),
  level_standard: T('Chuẩn', 'Standard'),
  level_advanced: T('Nâng cao', 'Advanced'),
  lv_nb: T('Nhận biết', 'Recall'),
  lv_th: T('Thông hiểu', 'Comprehension'),
  lv_vd: T('Vận dụng', 'Application'),
  part1: T('Phần I. Trắc nghiệm nhiều lựa chọn', 'Part I. Multiple choice'),
  part2: T('Phần II. Trắc nghiệm Đúng/Sai', 'Part II. True/False'),
  part3: T('Phần III. Trả lời ngắn', 'Part III. Short answer'),
  // Nhãn các dòng trong thẻ từ vựng (Glossary dạng danh sách, không kẻ bảng)
  g_term: T('Từ tiếng Anh', 'English term'),
  g_ipa: T('Phiên âm IPA', 'IPA'),
  g_read: T('Cách đọc (bồi)', 'Sounds like (Vietnamese)'),
  g_vi: T('Nghĩa tiếng Việt', 'Vietnamese meaning'),
  g_listen: T('Nghe', 'Listen'),
  g_check: T('Đọc để kiểm tra', 'Read to check'),
  g_example: T('Ví dụ', 'Example'),
  speechUnsupported: T(
    'Trình duyệt này không hỗ trợ nhận dạng giọng nói. Hãy dùng Chrome hoặc Edge để dùng nút “Đọc để kiểm tra”.',
    'This browser does not support speech recognition. Please use Chrome or Edge for the “Read to check” button.'
  ),
};

// ---------------------------------------------------------------------
// CÁC HỆ DÙNG LẠI NHIỀU NƠI (hàng = [a, b, c, d])
// ---------------------------------------------------------------------
const IV = ['I_1', 'I_2', 'I_3'];
const GA: Cell[][] = [[1, 1, 0, 3000], [3, -5, 0, 0], [21, -2, -21, 0]];
const RUNG: Cell[][] = [[1, 1, 1, 16100], [20, -3, -3, 0], [10, 5, 1, 87200]];
const DIEN: Cell[][] = [[1, -1, -1, 0], [25, 36, 0, 60], [0, 36, -45, 0]];
const CC5: Cell[][] = [[5, -1, 1, 310], [2, -3, -1, -640], [1, 2, -1, 470]];

// ---------------------------------------------------------------------
// 2. LÝ THUYẾT (Tab 1) – 5 mục, có canvas tương tác
//    canvas: 'model' | 'balance' | 'circuit' | 'market' | 'leontief'  (xem prompt)
// ---------------------------------------------------------------------
export const THEORY_SECTIONS = [
  {
    id: 'muc-1',
    pages: '15–16',
    canvas: 'model',
    title: T('1. Giải bài toán bằng cách lập hệ phương trình (ứng dụng trong sinh học)', '1. Solving a problem by setting up a system (an application in biology)'),
    theory: [
      T(
        r`Hệ phương trình bậc nhất ba ẩn được vận dụng để giải quyết rất nhiều bài toán khác nhau trong các lĩnh vực vật lí, hoá học, sinh học, kinh tế học, ...`,
        r`Systems of linear equations in three unknowns are used to solve many different problems in physics, chemistry, biology, economics, ...`
      ),
      T(
        r`Để giải bài toán bằng cách lập hệ phương trình, ta tiến hành theo ba bước:
Bước 1. Lập hệ phương trình: chọn ẩn và đặt điều kiện cho ẩn; biểu diễn các đại lượng chưa biết theo các ẩn và các đại lượng đã biết; lập các phương trình biểu thị mối quan hệ giữa các đại lượng.
Bước 2. Giải hệ phương trình nói trên.
Bước 3. Kiểm tra xem trong các nghiệm của hệ phương trình, nghiệm nào thích hợp với bài toán và kết luận.`,
        r`To solve a problem by setting up a system of equations, we follow three steps:
Step 1. Set up the system: choose the unknowns and state their conditions; express the unknown quantities in terms of the unknowns and the known quantities; write equations expressing the relationships between the quantities.
Step 2. Solve the system.
Step 3. Check which solutions of the system fit the problem and conclude.`
      ),
      T(
        r`Nhiều bài toán thực tiễn dẫn đến phải đặt ẩn và giải hệ phương trình. Cách làm như vậy gọi là giải bài toán bằng cách lập hệ phương trình.`,
        r`Many real-life problems require introducing unknowns and solving a system of equations. This method is called solving a problem by setting up a system of equations.`
      ),
      T(
        r`Mẫu dịch hay gặp: tỉ lệ $x : y = a : b$ nghĩa là $\dfrac{x}{y} = \dfrac{a}{b}$, tức $bx - ay = 0$ (Bài toán gà giống: $x : y = 5 : 3$ cho $3x - 5y = 0$); “$a\%$ của $S$” là $\dfrac{a}{100}S$ (Ví dụ 1: $x = \dfrac{15}{100}(y + z)$ hay $20x - 3y - 3z = 0$); số cây trên $1$ ha khi biết số cây trong ô $100\ \text{m}^2$ là nhân với $\dfrac{10\,000}{100} = 100$.`,
        r`Common translations: a ratio $x : y = a : b$ means $\dfrac{x}{y} = \dfrac{a}{b}$, i.e. $bx - ay = 0$ (breeding chicken problem: $x : y = 5 : 3$ gives $3x - 5y = 0$); “$a\%$ of $S$” is $\dfrac{a}{100}S$ (Example 1: $x = \dfrac{15}{100}(y + z)$, i.e. $20x - 3y - 3z = 0$); the number of trees per $1$ ha from the count in a $100\ \text{m}^2$ plot is that count times $\dfrac{10\,000}{100} = 100$.`
      ),
      T(
        r`Ví dụ 1 (rừng ngập mặn): gọi $x, y, z$ là số cây bần, đước, mắm trong $1$ ha thì ta được hệ
${sv(RUNG)}
Giải hệ được $x = 2\,100$, $y = 13\,050$, $z = 950$. Sinh khối: bần $10x = 21$ tấn/ha; đước $5y = 65{,}25$ tấn/ha; mắm $z = 0{,}95$ tấn/ha. (Sinh khối là tổng trọng lượng của sinh vật sống trên một đơn vị diện tích.)`,
        r`Example 1 (mangrove forest): let $x, y, z$ be the numbers of Sonneratia, Rhizophora and Avicennia trees in $1$ ha; we get the system
${se(RUNG)}
Solving gives $x = 2{,}100$, $y = 13{,}050$, $z = 950$. Biomass: Sonneratia $10x = 21$ tonnes/ha; Rhizophora $5y = 65.25$ tonnes/ha; Avicennia $z = 0.95$ tonnes/ha. (Biomass is the total weight of living organisms per unit of area.)`
      ),
    ],
    simple: T(
      r`Đọc kĩ đề, đặt ba ẩn có đơn vị, mỗi dữ kiện cho một phương trình. Giải hệ xong phải đối chiếu điều kiện (số con, số cây phải là số nguyên không âm) rồi mới kết luận.`,
      r`Read the problem carefully, introduce three unknowns with units, and turn each piece of data into one equation. After solving, check the conditions (numbers of animals or trees must be non-negative integers) before concluding.`
    ),
    pitfall: T(
      r`Tỉ lệ $5 : 3$ giữa gà trống và gà mái: viết $3x = 5y$, đừng viết nhầm $5x = 3y$.
Đổi đơn vị trước khi lập phương trình (tấn → kg, ha → $\text{m}^2$).
Nghiệm của hệ có thể không nguyên (Bài toán gà giống cho $z \approx 1\,767{,}86$): phải làm tròn hợp lí vì số con là số nguyên, rồi nói rõ đó là xấp xỉ.
Phần trăm phải đổi ra phân số/thập phân: $15\% = \dfrac{15}{100}$.`,
      r`A rooster-to-hen ratio $5 : 3$ gives $3x = 5y$, not $5x = 3y$.
Convert units before writing equations (tonnes → kg, ha → $\text{m}^2$).
A solution may not be an integer (the breeding chicken problem gives $z \approx 1{,}767.86$): round sensibly because animals are counted in whole numbers, and say it is an approximation.
Convert percentages to fractions/decimals: $15\% = \dfrac{15}{100}$.`
    ),
  },
  {
    id: 'muc-2',
    pages: '17–18',
    canvas: 'balance',
    title: T('2. Ứng dụng trong hoá học: cân bằng phương trình phản ứng', '2. Applications in chemistry: balancing chemical equations'),
    theory: [
      T(
        r`Ứng dụng đơn giản nhất của hệ phương trình bậc nhất trong môn Hoá học là để cân bằng phương trình phản ứng hoá học. Các hệ phương trình trong trường hợp này thường có vô số nghiệm và người ta thường chọn nghiệm nguyên dương nhỏ nhất.`,
        r`The simplest use of linear systems in chemistry is balancing chemical reaction equations. The systems in this case usually have infinitely many solutions and people usually choose the smallest positive integer solution.`
      ),
      T(
        r`Cách làm: đặt hệ số chưa biết $x, y, z, \dots$ trước từng chất; lập mỗi phương trình từ số nguyên tử của MỘT nguyên tố ở hai vế phải bằng nhau; giải hệ rồi chọn nghiệm nguyên dương nhỏ nhất.`,
        r`Method: put unknown coefficients $x, y, z, \dots$ before each substance; write one equation per element (the number of atoms of that element must be equal on both sides); solve the system and choose the smallest positive integer solution.`
      ),
      T(
        r`Ví dụ 2: $\mathrm{H_2 + O_2 \xrightarrow{t^{\circ}} H_2O}$. Đặt $x\,\mathrm{H_2} + y\,\mathrm{O_2} \to z\,\mathrm{H_2O}$. Số nguyên tử hydrogen: $2x = 2z$; oxygen: $2y = z$. Hệ có vô số nghiệm $x = z = 2y$; chọn $y = 1$ được $x = z = 2$: $\mathrm{2H_2 + O_2 \to 2H_2O}$.`,
        r`Example 2: $\mathrm{H_2 + O_2 \xrightarrow{t^{\circ}} H_2O}$. Write $x\,\mathrm{H_2} + y\,\mathrm{O_2} \to z\,\mathrm{H_2O}$. Hydrogen atoms: $2x = 2z$; oxygen atoms: $2y = z$. The system has infinitely many solutions $x = z = 2y$; choosing $y = 1$ gives $x = z = 2$: $\mathrm{2H_2 + O_2 \to 2H_2O}$.`
      ),
      T(
        r`Ví dụ 3 (quang hợp): $\mathrm{CO_2 + H_2O \to C_6H_{12}O_6 + O_2}$. Đặt $x\,\mathrm{CO_2} + y\,\mathrm{H_2O} \to z\,\mathrm{C_6H_{12}O_6} + t\,\mathrm{O_2}$. Carbon: $x = 6z$; hydrogen: $2y = 12z$; oxygen: $2x + y = 6z + 2t$. Chia cả ba phương trình cho $t$ rồi đặt $X = \dfrac{x}{t}$, $Y = \dfrac{y}{t}$, $Z = \dfrac{z}{t}$ ta được hệ bậc nhất ba ẩn
${svr(['X - 6Z = 0', 'Y - 6Z = 0', '2X + Y - 6Z = 2'])}
Giải bằng máy tính cầm tay: $X = 1$, $Y = 1$, $Z = \dfrac{1}{6}$, nên $x = y = t = 6z$. Chọn $z = 1$: $\mathrm{6CO_2 + 6H_2O \to C_6H_{12}O_6 + 6O_2}$.`,
        r`Example 3 (photosynthesis): $\mathrm{CO_2 + H_2O \to C_6H_{12}O_6 + O_2}$. Write $x\,\mathrm{CO_2} + y\,\mathrm{H_2O} \to z\,\mathrm{C_6H_{12}O_6} + t\,\mathrm{O_2}$. Carbon: $x = 6z$; hydrogen: $2y = 12z$; oxygen: $2x + y = 6z + 2t$. Divide all three equations by $t$ and set $X = \dfrac{x}{t}$, $Y = \dfrac{y}{t}$, $Z = \dfrac{z}{t}$ to get a linear system in three unknowns
${svr(['X - 6Z = 0', 'Y - 6Z = 0', '2X + Y - 6Z = 2'])}
Solving with the calculator: $X = 1$, $Y = 1$, $Z = \dfrac{1}{6}$, so $x = y = t = 6z$. Choosing $z = 1$: $\mathrm{6CO_2 + 6H_2O \to C_6H_{12}O_6 + 6O_2}$.`
      ),
    ],
    simple: T(
      r`Cân bằng phản ứng nghĩa là “số nguyên tử mỗi nguyên tố ở hai vế phải bằng nhau”. Mỗi nguyên tố cho một phương trình; hệ thường thiếu một phương trình nên có vô số nghiệm — ta chọn nghiệm nguyên dương nhỏ nhất.`,
      r`Balancing means “the number of atoms of each element must be the same on both sides”. Each element gives one equation; the system is usually one equation short, so it has infinitely many solutions — we pick the smallest positive integer one.`
    ),
    pitfall: T(
      r`Chỉ số dưới trong công thức hoá học là số nguyên tử trong MỘT phân tử: $\mathrm{C_6H_{12}O_6}$ có $6$ carbon, $12$ hydrogen, $6$ oxygen; hệ số đặt trước chất nhân với tất cả.
Với oxygen ở nhiều chất, cộng đủ các số nguyên tử (ví dụ $2x + y = 6z + 2t$).
Hệ có vô số nghiệm là bình thường: không phải “sai”. Phải chọn nghiệm nguyên dương nhỏ nhất (và bỏ các hệ số bằng $0$ hoặc âm).
Nếu nghiệm là phân số, nhân với mẫu chung để được số nguyên (Luyện tập 1: $y = \dfrac{25}{2}x$ nên chọn $x = 2$).`,
      r`A subscript in a chemical formula is the number of atoms in ONE molecule: $\mathrm{C_6H_{12}O_6}$ has $6$ carbon, $12$ hydrogen and $6$ oxygen atoms; the coefficient in front multiplies everything.
When oxygen appears in several substances, add all its atoms (for example $2x + y = 6z + 2t$).
Infinitely many solutions is normal, not an error: choose the smallest positive integer solution (discard zero or negative coefficients).
If a solution is a fraction, multiply by the common denominator to get integers (Practice 1: $y = \dfrac{25}{2}x$, so choose $x = 2$).`
    ),
  },
  {
    id: 'muc-3',
    pages: '18',
    canvas: 'circuit',
    title: T('3. Ứng dụng trong vật lí: tính cường độ dòng điện', '3. Applications in physics: computing electric current'),
    theory: [
      T(
        r`Nhiều bài toán tính điện trở, cường độ dòng điện trong Điện học; tính vận tốc, gia tốc trong Cơ học cũng dẫn đến giải hệ phương trình bậc nhất.`,
        r`Many problems on resistance and current in electricity, and on velocity and acceleration in mechanics, also lead to linear systems.`
      ),
      T(
        r`Ví dụ 4: đoạn mạch Hình 1.1 gồm điện trở $R_1$ nối tiếp với hai điện trở $R_2$, $R_3$ mắc song song; $I_1$ là cường độ dòng điện mạch chính, $I_2$ và $I_3$ là cường độ dòng điện hai mạch rẽ, $U$ là hiệu điện thế giữa hai đầu đoạn mạch. Ba phương trình là:
${svr(['I_1 - I_2 - I_3 = 0', 'R_1I_1 + R_2I_2 = U', 'R_2I_2 - R_3I_3 = 0'])}`,
        r`Example 4: the circuit of Figure 1.1 has resistor $R_1$ in series with two resistors $R_2$, $R_3$ in parallel; $I_1$ is the current in the main circuit, $I_2$ and $I_3$ are the currents in the two branches, and $U$ is the voltage across the whole circuit. The three equations are:
${svr(['I_1 - I_2 - I_3 = 0', 'R_1I_1 + R_2I_2 = U', 'R_2I_2 - R_3I_3 = 0'])}`
      ),
      T(
        r`Ý nghĩa các phương trình: $I_1 = I_2 + I_3$ (dòng mạch chính bằng tổng hai dòng mạch rẽ); $R_1I_1 + R_2I_2 = U$ (hiệu điện thế trên $R_1$ cộng trên nhánh có $R_2$ bằng $U$); $R_2I_2 = R_3I_3$ (hai mạch rẽ song song có cùng hiệu điện thế).`,
        r`Meaning of the equations: $I_1 = I_2 + I_3$ (the main current equals the sum of the two branch currents); $R_1I_1 + R_2I_2 = U$ (the voltage across $R_1$ plus that across the branch with $R_2$ equals $U$); $R_2I_2 = R_3I_3$ (two parallel branches have the same voltage).`
      ),
      T(
        r`Với $R_1 = 25\ \Omega$, $R_2 = 36\ \Omega$, $R_3 = 45\ \Omega$, $U = 60\ \text{V}$ ta có hệ
${sv(DIEN, IV)}
Dùng máy tính cầm tay: $I_1 = \dfrac{4}{3}\ \text{A}$, $I_2 = \dfrac{20}{27}\ \text{A}$, $I_3 = \dfrac{16}{27}\ \text{A}$.`,
        r`With $R_1 = 25\ \Omega$, $R_2 = 36\ \Omega$, $R_3 = 45\ \Omega$, $U = 60\ \text{V}$ we get the system
${se(DIEN, IV)}
Using the calculator: $I_1 = \dfrac{4}{3}\ \text{A}$, $I_2 = \dfrac{20}{27}\ \text{A}$, $I_3 = \dfrac{16}{27}\ \text{A}$.`
      ),
    ],
    simple: T(
      r`Trong mạch điện, “dòng điện đi vào một nút bằng dòng điện đi ra” và “hai nhánh song song có cùng hiệu điện thế” cho các phương trình bậc nhất với các ẩn là dòng điện.`,
      r`In a circuit, “current into a junction equals current out” and “two parallel branches have the same voltage” give linear equations whose unknowns are the currents.`
    ),
    pitfall: T(
      r`Thay đúng đơn vị: điện trở $\Omega$, hiệu điện thế $\text{V}$, cường độ $\text{A}$.
Hệ số $0$ vẫn phải nhập khi dùng máy tính (phương trình $25I_1 + 36I_2 = 60$ nhập là $25, 36, 0, 60$).
Kiểm tra lại: $I_1 = I_2 + I_3$ và $25I_1 + 36I_2 = 60$ với nghiệm tìm được.
Nghiệm là phân số thì giữ nguyên dạng phân số (hoặc làm tròn nếu đề yêu cầu).`,
      r`Use correct units: resistance $\Omega$, voltage $\text{V}$, current $\text{A}$.
Zero coefficients must still be entered on the calculator (the equation $25I_1 + 36I_2 = 60$ is entered as $25, 36, 0, 60$).
Check: $I_1 = I_2 + I_3$ and $25I_1 + 36I_2 = 60$ with the solution you found.
Keep fractional solutions as fractions (or round only if asked).`
    ),
  },
  {
    id: 'muc-4',
    pages: '18–20',
    canvas: 'market',
    title: T('4. Giải bài toán cân bằng cung – cầu', '4. Solving supply–demand equilibrium problems'),
    theory: [
      T(
        r`Giá cả của một mặt hàng trên thị trường phụ thuộc vào ba yếu tố chính: giá trị của bản thân hàng hoá đó; giá trị đồng tiền; quan hệ cung và cầu về mặt hàng đó. Giá cả của mặt hàng này còn ảnh hưởng tới giá cả của mặt hàng khác, nên bài toán cân bằng cung – cầu thường dẫn đến hệ phương trình bậc nhất nhiều ẩn.`,
        r`The price of a good in the market depends on three main factors: the value of the good itself; the value of money; and the supply–demand relationship for that good. The price of one good also affects the prices of other goods, so supply–demand equilibrium problems usually lead to linear systems with several unknowns.`
      ),
      T(
        r`Xét ba mặt hàng thịt lợn, thịt bò, thịt gà với giá $1$ kg lần lượt là $x, y, z$ (nghìn đồng, $x, y, z > 0$). $Q_{S_1}, Q_{S_2}, Q_{S_3}$ là lượng thịt lợn, bò, gà mà người bán chấp thuận bán; $Q_{D_1}, Q_{D_2}, Q_{D_3}$ là lượng thịt lợn, bò, gà mà người mua chấp thuận mua với giá tương ứng. Người bán và người mua cùng hài lòng (giá hợp lí nhất) khi lượng cung bằng lượng cầu ở mỗi mặt hàng.`,
        r`Consider three goods — pork, beef and chicken — with prices per kg $x, y, z$ (thousand VND, $x, y, z > 0$). $Q_{S_1}, Q_{S_2}, Q_{S_3}$ are the quantities of pork, beef and chicken that sellers agree to sell; $Q_{D_1}, Q_{D_2}, Q_{D_3}$ are the quantities buyers agree to buy at the corresponding prices. Sellers and buyers are both satisfied (the most reasonable prices) when supply equals demand for each good.`
      ),
      T(
        r`Trong kinh tế học người ta gọi: các hàm $Q_{S_1}, Q_{S_2}, Q_{S_3}$ phụ thuộc vào ba biến giá $x, y, z$ là hàm cung (supply function); các hàm $Q_{D_1}, Q_{D_2}, Q_{D_3}$ phụ thuộc vào $x, y, z$ là hàm cầu (demand function); hệ phương trình
${svr(['Q_{S_1} = Q_{D_1}', 'Q_{S_2} = Q_{D_2}', 'Q_{S_3} = Q_{D_3}'])}
gọi là hệ phương trình cân bằng cung – cầu.`,
        r`In economics: the functions $Q_{S_1}, Q_{S_2}, Q_{S_3}$ depending on the three prices $x, y, z$ are called supply functions; the functions $Q_{D_1}, Q_{D_2}, Q_{D_3}$ depending on $x, y, z$ are called demand functions; the system
${svr(['Q_{S_1} = Q_{D_1}', 'Q_{S_2} = Q_{D_2}', 'Q_{S_3} = Q_{D_3}'])}
is called the supply–demand equilibrium system.`
      ),
      T(
        r`Ví dụ 5: với $Q_{S_1} = -120 + 2x$, $Q_{D_1} = 190 - 3x + y - z$, $Q_{S_2} = -200 + 2y$, $Q_{D_2} = 440 + 2x - y - z$, $Q_{S_3} = -210 + 3z$, $Q_{D_3} = 260 - x - 2y + 4z$, hệ cân bằng thu gọn là
${sv(CC5)}
Dùng máy tính cầm tay: $x = 90$, $y = 240$, $z = 100$: giá hợp lí nhất là $90$ nghìn đồng/kg (thịt lợn), $240$ nghìn đồng/kg (thịt bò) và $100$ nghìn đồng/kg (thịt gà).`,
        r`Example 5: with $Q_{S_1} = -120 + 2x$, $Q_{D_1} = 190 - 3x + y - z$, $Q_{S_2} = -200 + 2y$, $Q_{D_2} = 440 + 2x - y - z$, $Q_{S_3} = -210 + 3z$, $Q_{D_3} = 260 - x - 2y + 4z$, the reduced equilibrium system is
${se(CC5)}
Using the calculator: $x = 90$, $y = 240$, $z = 100$: the most reasonable prices are $90$ thousand VND/kg (pork), $240$ thousand VND/kg (beef) and $100$ thousand VND/kg (chicken).`
      ),
      T(
        r`Chú ý: Trong thực tế, thị trường hàng hoá rất phức tạp vì có nhiều mặt hàng. Khi đó hệ phương trình cân bằng cung – cầu là hệ nhiều ẩn, nhiều phương trình nên rất khó giải. Ngoài ra, giá cả hàng hoá còn phụ thuộc nhiều yếu tố khác chứ không chỉ là quan hệ cung – cầu.`,
        r`Note: In reality the goods market is very complicated because there are many goods. The supply–demand equilibrium system is then a system with many unknowns and equations and is very hard to solve. Moreover, prices depend on many other factors, not only on the supply–demand relationship.`
      ),
    ],
    simple: T(
      r`Cân bằng cung – cầu: với mỗi mặt hàng, cho “lượng bán” bằng “lượng mua”. Chuyển hết ẩn về một vế để được phương trình dạng $ax + by + cz = d$.`,
      r`Supply–demand equilibrium: for each good, set “quantity sold” equal to “quantity bought”. Move all unknowns to one side to get an equation $ax + by + cz = d$.`
    ),
    pitfall: T(
      r`Khi chuyển vế phải đổi dấu: $-120 + 2x = 190 - 3x + y - z$ cho $5x - y + z = 310$ (không phải $-x - y + z$).
Có thể nhân hai vế với $-1$ để hệ số dương, nhưng phải nhân cả vế phải ($-2x + 3y + z = 640$ hay $2x - 3y - z = -640$).
Điều kiện thực tế: giá phải dương và lượng cung, lượng cầu không âm; hãy kiểm tra $Q_{S_i} \ge 0$ tại nghiệm.
Đơn vị giá là nghìn đồng/kg.`,
      r`When moving terms across, change signs: $-120 + 2x = 190 - 3x + y - z$ gives $5x - y + z = 310$ (not $-x - y + z$).
You may multiply both sides by $-1$ to make coefficients positive, but multiply the right side too ($-2x + 3y + z = 640$ or $2x - 3y - z = -640$).
Real-life conditions: prices must be positive and supply and demand quantities non-negative; check $Q_{S_i} \ge 0$ at the solution.
The price unit is thousand VND per kg.`
    ),
  },
  {
    id: 'muc-5',
    pages: '21–22',
    canvas: 'leontief',
    title: T('5. Em có biết? Mô hình kinh tế Leontief (đọc thêm)', '5. Did you know? The Leontief economic model (further reading)'),
    theory: [
      T(
        r`Wassily Leontief (1906 – 1999) là nhà kinh tế học người Mỹ, gốc Nga. Ông đã đóng góp một số lí thuyết sâu sắc cho kinh tế học, trong đó mô hình kinh tế Leontief đưa ông đến với giải thưởng Nobel năm 1973. Mô hình biểu thị sự phụ thuộc giữa các ngành sản xuất trong một nền kinh tế bởi một hệ phương trình bậc nhất.`,
        r`Wassily Leontief (1906 – 1999) was an American economist of Russian origin. He made several deep contributions to economics, among them the Leontief economic model, which earned him the 1973 Nobel Prize. The model expresses the dependence among production industries in an economy by a linear system.`
      ),
      T(
        r`Xét nền kinh tế gồm $n$ ngành sản xuất hàng hoá $N_1, \dots, N_n$. Để sản xuất ra một đơn vị hàng hoá, ngành $N_j$ cần tiêu thụ $a_{ij}$ đơn vị hàng hoá của ngành $N_i$. Vấn đề: tính số đơn vị hàng hoá $x_1, \dots, x_n$ mà mỗi ngành cần sản xuất để sau tiêu thụ do sản xuất, ngành $N_i$ còn $b_i$ đơn vị hàng hoá xuất ra ngoài nền kinh tế.`,
        r`Consider an economy with $n$ industries $N_1, \dots, N_n$ producing goods. To produce one unit of goods, industry $N_j$ needs to consume $a_{ij}$ units of goods of industry $N_i$. The problem: find the numbers of units $x_1, \dots, x_n$ that each industry must produce so that, after the consumption caused by production, industry $N_i$ has $b_i$ units left to supply outside the economy.`
      ),
      T(
        r`Sau tiêu thụ do sản xuất, ngành $N_i$ còn lại $x_i - a_{i1}x_1 - \cdots - a_{in}x_n$ đơn vị, và số này phải bằng $b_i$:
${svr(['x_1 - a_{11}x_1 - a_{12}x_2 - \\cdots - a_{1n}x_n = b_1', '\\cdots\\cdots\\cdots\\cdots\\cdots\\cdots\\cdots\\cdots', 'x_n - a_{n1}x_1 - a_{n2}x_2 - \\cdots - a_{nn}x_n = b_n'])}
hay $(1 - a_{11})x_1 - a_{12}x_2 - \cdots - a_{1n}x_n = b_1$, ..., $-a_{n1}x_1 - a_{n2}x_2 - \cdots + (1 - a_{nn})x_n = b_n$.`,
        r`After consumption caused by production, industry $N_i$ has $x_i - a_{i1}x_1 - \cdots - a_{in}x_n$ units left, and this must equal $b_i$:
${svr(['x_1 - a_{11}x_1 - a_{12}x_2 - \\cdots - a_{1n}x_n = b_1', '\\cdots\\cdots\\cdots\\cdots\\cdots\\cdots\\cdots\\cdots', 'x_n - a_{n1}x_1 - a_{n2}x_2 - \\cdots - a_{nn}x_n = b_n'])}
that is $(1 - a_{11})x_1 - a_{12}x_2 - \cdots - a_{1n}x_n = b_1$, ..., $-a_{n1}x_1 - a_{n2}x_2 - \cdots + (1 - a_{nn})x_n = b_n$.`
      ),
      T(
        r`Trường hợp $n = 3$, hệ trên trở thành hệ phương trình bậc nhất ba ẩn. Phương pháp Gauss còn được áp dụng cho hệ phương trình bậc nhất $n$ ẩn, do đó hệ phương trình gắn với mô hình kinh tế Leontief là hoàn toàn có thể giải quyết được. (Theo Wassily Leontief (1986), Input-output Economics, Oxford University Press.)`,
        r`When $n = 3$, the system becomes a linear system in three unknowns. Gaussian elimination also applies to linear systems with $n$ unknowns, so the system attached to the Leontief model can be solved completely. (From Wassily Leontief (1986), Input-output Economics, Oxford University Press.)`
      ),
    ],
    simple: T(
      r`Mỗi ngành vừa SẢN XUẤT hàng hoá vừa TIÊU THỤ hàng hoá của các ngành khác. Phần còn lại sau tiêu thụ mới là phần xuất ra ngoài nền kinh tế: đó chính là một phương trình bậc nhất cho mỗi ngành.`,
      r`Each industry both PRODUCES goods and CONSUMES goods of other industries. What remains after consumption is what can be supplied to the outside: that gives one linear equation per industry.`
    ),
    pitfall: T(
      r`Phân biệt $a_{ij}$ (đơn vị hàng hoá ngành $N_i$ mà ngành $N_j$ cần để làm ra MỘT đơn vị) với $a_{ij}x_j$ (tổng lượng cần khi sản xuất $x_j$ đơn vị).
Chỉ số $i, j$ có thứ tự: $a_{12} \ne a_{21}$ nói chung.
Phần này là đọc thêm: không phải nội dung bắt buộc để làm bài tập, nhưng cho thấy hệ phương trình bậc nhất nhiều ẩn có ứng dụng thật.`,
      r`Distinguish $a_{ij}$ (units of goods of industry $N_i$ that industry $N_j$ needs to make ONE unit) from $a_{ij}x_j$ (the total needed when producing $x_j$ units).
The indices $i, j$ are ordered: in general $a_{12} \ne a_{21}$.
This part is further reading: it is not required for the exercises, but it shows that linear systems with many unknowns have real applications.`
    ),
  },
];

// ---------------------------------------------------------------------
// 3. BẢNG CÔNG THỨC CẦN NHỚ (Drawer + bản rút gọn ở Tab 1)
// ---------------------------------------------------------------------
export const FORMULA_SHEET = [
  {
    group: T('Ba bước giải bài toán bằng cách lập hệ', 'Three steps for solving by setting up a system'),
    rows: [
      {
        name: T('Bước 1: Lập hệ', 'Step 1: Set up the system'),
        tex: T(r`x,\ y,\ z > 0`, r`x,\ y,\ z > 0`),
        note: T(r`Chọn ẩn, đặt điều kiện; mỗi dữ kiện cho một phương trình.`, r`Choose unknowns and conditions; each piece of data gives one equation.`),
      },
      {
        name: T('Bước 2: Giải hệ', 'Step 2: Solve the system'),
        tex: T(r`ax + by + cz = d`, r`ax + by + cz = d`),
        note: T(r`Dùng phương pháp Gauss hoặc máy tính cầm tay.`, r`Use Gaussian elimination or the calculator.`),
      },
      {
        name: T('Bước 3: Kiểm tra, kết luận', 'Step 3: Check and conclude'),
        tex: T(r`(x_0; y_0; z_0)`, r`(x_0; y_0; z_0)`),
        note: T(r`Chọn nghiệm thích hợp với bài toán, ghi đơn vị.`, r`Choose the solution that fits the problem; state units.`),
      },
    ],
  },
  {
    group: T('Dịch đề bài sang phương trình', 'Translating a problem into equations'),
    rows: [
      {
        name: T('Tỉ lệ $x : y = a : b$', 'Ratio $x : y = a : b$'),
        tex: T(r`bx - ay = 0`, r`bx - ay = 0`),
        note: T(r`Ví dụ $5 : 3$ cho $3x - 5y = 0$.`, r`Example: $5 : 3$ gives $3x - 5y = 0$.`),
      },
      {
        name: T('$a\\%$ của $S$', '$a\\%$ of $S$'),
        tex: T(r`\dfrac{a}{100}\,S`, r`\dfrac{a}{100}\,S`),
        note: T(r`Ví dụ $15\%(y+z)$ là $0{,}15(y+z)$.`, r`Example: $15\%(y+z)$ is $0.15(y+z)$.`),
      },
      {
        name: T('$A$ nhiều hơn $B$ là $m$', '$A$ is $m$ more than $B$'),
        tex: T(r`A - B = m`, r`A - B = m`),
        note: T(r`Ví dụ giá thịt bò hơn thịt lợn $m$ nghìn đồng.`, r`For example beef costs $m$ thousand VND more than pork.`),
      },
    ],
  },
  {
    group: T('Cân bằng phương trình hoá học', 'Balancing chemical equations'),
    rows: [
      {
        name: T('Đặt hệ số', 'Unknown coefficients'),
        tex: T(r`x\,\mathrm{H_2} + y\,\mathrm{O_2} \to z\,\mathrm{H_2O}`, r`x\,\mathrm{H_2} + y\,\mathrm{O_2} \to z\,\mathrm{H_2O}`),
        note: T(r`Mỗi nguyên tố cho một phương trình (số nguyên tử hai vế bằng nhau).`, r`Each element gives one equation (equal numbers of atoms on both sides).`),
      },
      {
        name: T('Ví dụ 2', 'Example 2'),
        tex: T(r`2x = 2z,\quad 2y = z \iff x = z = 2y`, r`2x = 2z,\quad 2y = z \iff x = z = 2y`),
        note: T(r`Chọn nghiệm nguyên dương nhỏ nhất: $\mathrm{2H_2 + O_2 \to 2H_2O}$.`, r`Smallest positive integer solution: $\mathrm{2H_2 + O_2 \to 2H_2O}$.`),
      },
      {
        name: T('Ví dụ 3', 'Example 3'),
        tex: T(r`\mathrm{6CO_2 + 6H_2O \to C_6H_{12}O_6 + 6O_2}`, r`\mathrm{6CO_2 + 6H_2O \to C_6H_{12}O_6 + 6O_2}`),
        note: T(r`Đặt $X = \dfrac{x}{t}$, $Y = \dfrac{y}{t}$, $Z = \dfrac{z}{t}$ để được hệ bậc nhất ba ẩn.`, r`Set $X = \dfrac{x}{t}$, $Y = \dfrac{y}{t}$, $Z = \dfrac{z}{t}$ to get a linear system in three unknowns.`),
      },
    ],
  },
  {
    group: T('Mạch điện (Hình 1.1)', 'Electric circuit (Figure 1.1)'),
    rows: [
      {
        name: T('Dòng mạch chính', 'Main current'),
        tex: T(r`I_1 = I_2 + I_3`, r`I_1 = I_2 + I_3`),
        note: T(r`Bằng tổng dòng hai mạch rẽ.`, r`Equals the sum of the two branch currents.`),
      },
      {
        name: T('Hiệu điện thế', 'Voltage'),
        tex: T(r`R_1I_1 + R_2I_2 = U`, r`R_1I_1 + R_2I_2 = U`),
        note: T(r`Trên $R_1$ cộng trên nhánh $R_2$.`, r`Across $R_1$ plus across the branch with $R_2$.`),
      },
      {
        name: T('Hai nhánh song song', 'Two parallel branches'),
        tex: T(r`R_2I_2 = R_3I_3`, r`R_2I_2 = R_3I_3`),
        note: T(r`Cùng hiệu điện thế.`, r`Same voltage.`),
      },
    ],
  },
  {
    group: T('Cân bằng cung – cầu', 'Supply–demand equilibrium'),
    rows: [
      {
        name: T('Hệ cân bằng', 'Equilibrium system'),
        tex: T(
          r`\left\{\begin{array}{l} Q_{S_1} = Q_{D_1} \\ Q_{S_2} = Q_{D_2} \\ Q_{S_3} = Q_{D_3} \end{array}\right.`,
          r`\left\{\begin{array}{l} Q_{S_1} = Q_{D_1} \\ Q_{S_2} = Q_{D_2} \\ Q_{S_3} = Q_{D_3} \end{array}\right.`
        ),
        note: T(r`$Q_S$: hàm cung, $Q_D$: hàm cầu; $x, y, z$ là giá ba mặt hàng.`, r`$Q_S$: supply function, $Q_D$: demand function; $x, y, z$ are the prices of the three goods.`),
      },
      {
        name: T('Ví dụ 5 (thu gọn)', 'Example 5 (reduced)'),
        tex: T(sysTex(CC5, 'vi'), sysTex(CC5, 'en')),
        note: T(r`Nghiệm $(x; y; z) = (90; 240; 100)$.`, r`Solution $(x; y; z) = (90; 240; 100)$.`),
      },
    ],
  },
  {
    group: T('Mô hình Leontief (đọc thêm)', 'Leontief model (further reading)'),
    rows: [
      {
        name: T('Phương trình của ngành $N_i$', 'Equation of industry $N_i$'),
        tex: T(r`x_i - a_{i1}x_1 - \cdots - a_{in}x_n = b_i`, r`x_i - a_{i1}x_1 - \cdots - a_{in}x_n = b_i`),
        note: T(r`$n = 3$ cho hệ bậc nhất ba ẩn.`, r`$n = 3$ gives a linear system in three unknowns.`),
      },
    ],
  },
];

// ---------------------------------------------------------------------
// 4. TỪ VỰNG (chỉ hiện khi bật English) – THẺ XẾP DỌC, KHÔNG KẺ BẢNG
//    IPA không dùng ký tự tổ hợp · viRead: cách đọc "bồi" · cat: nhóm lọc
//    cat: core = lập hệ & bài toán thực tế · bio = sinh học · chem = hoá học · phys = vật lí · econ = kinh tế
// ---------------------------------------------------------------------
export type GlossaryEntry = {
  term: string; ipa: string; viRead: string; vi: string;
  cat: 'core' | 'bio' | 'chem' | 'phys' | 'econ';
  example: string; exampleVi: string;
};
export const GLOSSARY: GlossaryEntry[] = [
  { term: 'word problem', ipa: '/wɜrd ˈprɑbləm/', viRead: 'wớt pra-bờ-lầm', vi: 'bài toán có lời văn', cat: 'core', example: 'We solve this word problem with a system of equations.', exampleVi: 'Ta giải bài toán có lời văn này bằng hệ phương trình.' },
  { term: 'set up a system', ipa: '/sɛt ʌp ə ˈsɪstəm/', viRead: 'xét ắp ờ xít-xờ-tầm', vi: 'lập hệ phương trình', cat: 'core', example: 'First, set up a system of equations.', exampleVi: 'Trước hết hãy lập hệ phương trình.' },
  { term: 'choose the unknowns', ipa: '/tʃuz ðə ʌnˈnoʊnz/', viRead: 'chu-z đờ ần-nôn-z', vi: 'chọn ẩn', cat: 'core', example: 'Choose the unknowns and state their conditions.', exampleVi: 'Chọn ẩn và nêu điều kiện của ẩn.' },
  { term: 'condition', ipa: '/kənˈdɪʃən/', viRead: 'cần-đí-sần', vi: 'điều kiện', cat: 'core', example: 'The unknowns must satisfy the condition.', exampleVi: 'Các ẩn phải thoả mãn điều kiện.' },
  { term: 'express', ipa: '/ɪkˈsprɛs/', viRead: 'ích-xờ-prét', vi: 'biểu diễn', cat: 'core', example: 'Express the unknown quantity in terms of x.', exampleVi: 'Biểu diễn đại lượng chưa biết theo x.' },
  { term: 'relationship', ipa: '/rɪˈleɪʃənʃɪp/', viRead: 'ri-lê-sần-síp', vi: 'mối quan hệ', cat: 'core', example: 'Write an equation for each relationship.', exampleVi: 'Viết một phương trình cho mỗi mối quan hệ.' },
  { term: 'quantity', ipa: '/ˈkwɑntəti/', viRead: 'quan-tờ-ti', vi: 'đại lượng, lượng', cat: 'core', example: 'The quantity of meat is measured in kilograms.', exampleVi: 'Lượng thịt được đo bằng ki-lô-gam.' },
  { term: 'check the solution', ipa: '/tʃɛk ðə səˈluʃən/', viRead: 'chéc đờ xờ-lu-sần', vi: 'kiểm tra nghiệm', cat: 'core', example: 'Check the solution in the original problem.', exampleVi: 'Kiểm tra nghiệm trong đề bài gốc.' },
  { term: 'conclude', ipa: '/kənˈklud/', viRead: 'cần-clu-đ', vi: 'kết luận', cat: 'core', example: 'Then conclude in words.', exampleVi: 'Sau đó kết luận bằng lời.' },
  { term: 'ratio', ipa: '/ˈreɪʃoʊ/', viRead: 'rê-sô', vi: 'tỉ lệ', cat: 'core', example: 'The ratio of roosters to hens is five to three.', exampleVi: 'Tỉ lệ gà trống và gà mái là 5 : 3.' },
  { term: 'percent', ipa: '/pərˈsɛnt/', viRead: 'pơ-xen-t', vi: 'phần trăm', cat: 'core', example: 'Fifteen percent of the trees are Sonneratia.', exampleVi: '15% số cây là cây bần.' },
  { term: 'average', ipa: '/ˈævərɪdʒ/', viRead: 'ác-vờ-rịch', vi: 'trung bình', cat: 'core', example: 'The average mass of a tree is ten kilograms.', exampleVi: 'Khối lượng trung bình của một cây là 10 kg.' },
  { term: 'total', ipa: '/ˈtoʊtəl/', viRead: 'tô-tồ', vi: 'tổng', cat: 'core', example: 'The total number of trees is sixteen thousand one hundred.', exampleVi: 'Tổng số cây là 16 100.' },
  { term: 'biomass', ipa: '/ˈbaɪoʊmæs/', viRead: 'bai-ô-mát', vi: 'sinh khối', cat: 'bio', example: 'The biomass of the forest is eighty-seven point two tonnes per hectare.', exampleVi: 'Sinh khối của rừng là 87,2 tấn/ha.' },
  { term: 'mangrove forest', ipa: '/ˈmæŋɡroʊv ˈfɔrəst/', viRead: 'méng-grôv phó-rừ-xt', vi: 'rừng ngập mặn', cat: 'bio', example: 'A mangrove forest grows near the sea.', exampleVi: 'Rừng ngập mặn mọc gần biển.' },
  { term: 'hectare', ipa: '/ˈhɛkter/', viRead: 'héc-te', vi: 'héc-ta', cat: 'bio', example: 'The forest has an area of one hectare.', exampleVi: 'Khu rừng có diện tích 1 ha.' },
  { term: 'species', ipa: '/ˈspiʃiz/', viRead: 'xờ-pi-sis', vi: 'loài', cat: 'bio', example: 'Three species grow in this forest.', exampleVi: 'Ba loài cây mọc trong khu rừng này.' },
  { term: 'rooster', ipa: '/ˈrustər/', viRead: 'ru-xtơ', vi: 'gà trống', cat: 'bio', example: 'Too many roosters are not efficient.', exampleVi: 'Quá nhiều gà trống thì không hiệu quả.' },
  { term: 'hen', ipa: '/hɛn/', viRead: 'hen', vi: 'gà mái', cat: 'bio', example: 'One rooster serves ten and a half hens.', exampleVi: 'Một gà trống ứng với 10,5 gà mái.' },
  { term: 'poultry farm', ipa: '/ˈpoʊltri fɑrm/', viRead: 'pôl-tri phạm', vi: 'trại gà', cat: 'bio', example: 'The poultry farm produces breeding chickens.', exampleVi: 'Trại gà sản xuất gà giống.' },
  { term: 'fertilizer', ipa: '/ˈfɜrtəlaɪzər/', viRead: 'phơ-tờ-lai-zơ', vi: 'phân bón', cat: 'bio', example: 'Mix three bags of fertilizer.', exampleVi: 'Trộn ba bao phân bón.' },
  { term: 'mixture', ipa: '/ˈmɪkstʃər/', viRead: 'mích-xờ-chơ', vi: 'hỗn hợp', cat: 'bio', example: 'The mixture has equal parts of N, P and K.', exampleVi: 'Hỗn hợp có N, P, K bằng nhau.' },
  { term: 'chemical reaction', ipa: '/ˈkɛmɪkəl riˈækʃən/', viRead: 'kê-mi-cồ ri-ác-sần', vi: 'phản ứng hoá học', cat: 'chem', example: 'Balance the chemical reaction.', exampleVi: 'Hãy cân bằng phản ứng hoá học.' },
  { term: 'balance the equation', ipa: '/ˈbæləns ði ɪˈkweɪʒən/', viRead: 'bá-lần-s đi i-quê-giần', vi: 'cân bằng phương trình', cat: 'chem', example: 'We balance the equation with a system.', exampleVi: 'Ta cân bằng phương trình bằng một hệ phương trình.' },
  { term: 'atom', ipa: '/ˈætəm/', viRead: 'á-tầm', vi: 'nguyên tử', cat: 'chem', example: 'Count the atoms on both sides.', exampleVi: 'Đếm số nguyên tử ở hai vế.' },
  { term: 'element', ipa: '/ˈɛləmənt/', viRead: 'e-lờ-mần-t', vi: 'nguyên tố', cat: 'chem', example: 'Each element gives one equation.', exampleVi: 'Mỗi nguyên tố cho một phương trình.' },
  { term: 'oxygen', ipa: '/ˈɑksɪdʒən/', viRead: 'ác-xi-giần', vi: 'khí oxygen', cat: 'chem', example: 'Water contains hydrogen and oxygen.', exampleVi: 'Nước chứa hydrogen và oxygen.' },
  { term: 'hydrogen', ipa: '/ˈhaɪdrədʒən/', viRead: 'hai-đrờ-giần', vi: 'khí hydrogen', cat: 'chem', example: 'Hydrogen burns in oxygen.', exampleVi: 'Hydrogen cháy trong oxygen.' },
  { term: 'carbon', ipa: '/ˈkɑrbən/', viRead: 'ca-bần', vi: 'carbon', cat: 'chem', example: 'Glucose contains six carbon atoms.', exampleVi: 'Glucose chứa sáu nguyên tử carbon.' },
  { term: 'photosynthesis', ipa: '/ˌfoʊtoʊˈsɪnθəsɪs/', viRead: 'phô-tô-xin-thờ-xít', vi: 'quang hợp', cat: 'chem', example: 'Photosynthesis makes glucose from carbon dioxide and water.', exampleVi: 'Quang hợp tạo glucose từ carbon dioxide và nước.' },
  { term: 'glucose', ipa: '/ˈɡlukoʊs/', viRead: 'glu-cô-s', vi: 'đường glucose', cat: 'chem', example: 'Plants make glucose in sunlight.', exampleVi: 'Thực vật tạo glucose dưới ánh sáng mặt trời.' },
  { term: 'smallest positive integers', ipa: '/ˈsmɔləst ˈpɑzətɪv ˈɪntɪdʒərz/', viRead: 'xmo-lịt-xt pa-zờ-tịv in-tì-giơ-z', vi: 'các số nguyên dương nhỏ nhất', cat: 'chem', example: 'Choose the smallest positive integers.', exampleVi: 'Chọn các số nguyên dương nhỏ nhất.' },
  { term: 'electric current', ipa: '/ɪˈlɛktrɪk ˈkɜrənt/', viRead: 'i-léc-trích cơ-rần-t', vi: 'dòng điện, cường độ dòng điện', cat: 'phys', example: 'Find the electric current in each branch.', exampleVi: 'Tìm cường độ dòng điện ở mỗi nhánh.' },
  { term: 'resistance', ipa: '/rɪˈzɪstəns/', viRead: 'ri-zít-tần-s', vi: 'điện trở', cat: 'phys', example: 'The resistance is twenty-five ohms.', exampleVi: 'Điện trở là 25 ôm.' },
  { term: 'resistor', ipa: '/rɪˈzɪstər/', viRead: 'ri-zít-tơ', vi: 'điện trở (linh kiện)', cat: 'phys', example: 'The circuit has three resistors.', exampleVi: 'Mạch có ba điện trở.' },
  { term: 'voltage', ipa: '/ˈvoʊltɪdʒ/', viRead: 'vôn-tịch', vi: 'hiệu điện thế', cat: 'phys', example: 'The voltage is sixty volts.', exampleVi: 'Hiệu điện thế là 60 vôn.' },
  { term: 'circuit', ipa: '/ˈsɜrkət/', viRead: 'xơ-kịt', vi: 'mạch điện', cat: 'phys', example: 'Look at the circuit in the figure.', exampleVi: 'Hãy xem mạch điện trong hình.' },
  { term: 'ampere', ipa: '/ˈæmpɪr/', viRead: 'ám-pia', vi: 'ampe (đơn vị dòng điện)', cat: 'phys', example: 'The current is four thirds of an ampere.', exampleVi: 'Dòng điện là 4/3 ampe.' },
  { term: 'ohm', ipa: '/oʊm/', viRead: 'ôm', vi: 'ôm (đơn vị điện trở)', cat: 'phys', example: 'Resistance is measured in ohms.', exampleVi: 'Điện trở được đo bằng ôm.' },
  { term: 'volt', ipa: '/voʊlt/', viRead: 'vôl-t', vi: 'vôn (đơn vị hiệu điện thế)', cat: 'phys', example: 'The battery gives sixty volts.', exampleVi: 'Nguồn cho hiệu điện thế 60 vôn.' },
  { term: 'parallel', ipa: '/ˈpɛrəlɛl/', viRead: 'pe-rờ-lèl', vi: 'song song', cat: 'phys', example: 'The two resistors are in parallel.', exampleVi: 'Hai điện trở mắc song song.' },
  { term: 'branch', ipa: '/bræntʃ/', viRead: 'brén-ch', vi: 'nhánh (mạch rẽ)', cat: 'phys', example: 'The current splits into two branches.', exampleVi: 'Dòng điện chia thành hai nhánh.' },
  { term: 'supply function', ipa: '/səˈplaɪ ˈfʌŋkʃən/', viRead: 'xờ-plai phấng-sần', vi: 'hàm cung', cat: 'econ', example: 'The supply function depends on the price.', exampleVi: 'Hàm cung phụ thuộc vào giá.' },
  { term: 'demand function', ipa: '/dɪˈmænd ˈfʌŋkʃən/', viRead: 'đi-mán-đ phấng-sần', vi: 'hàm cầu', cat: 'econ', example: 'The demand function falls when the price rises.', exampleVi: 'Hàm cầu giảm khi giá tăng.' },
  { term: 'market equilibrium', ipa: '/ˈmɑrkət ˌikwəˈlɪbriəm/', viRead: 'ma-két i-quờ-líp-bri-ầm', vi: 'cân bằng thị trường', cat: 'econ', example: 'At market equilibrium, supply equals demand.', exampleVi: 'Ở cân bằng thị trường, cung bằng cầu.' },
  { term: 'seller', ipa: '/ˈsɛlər/', viRead: 'xe-lơ', vi: 'người bán', cat: 'econ', example: 'The seller agrees to sell at this price.', exampleVi: 'Người bán đồng ý bán với giá này.' },
  { term: 'buyer', ipa: '/ˈbaɪər/', viRead: 'bai-ơ', vi: 'người mua', cat: 'econ', example: 'The buyer agrees to buy at this price.', exampleVi: 'Người mua đồng ý mua với giá này.' },
  { term: 'price', ipa: '/praɪs/', viRead: 'prai-x', vi: 'giá', cat: 'econ', example: 'The price of pork is ninety thousand dong per kilogram.', exampleVi: 'Giá thịt lợn là 90 nghìn đồng/kg.' },
  { term: 'pork', ipa: '/pɔrk/', viRead: 'po-k', vi: 'thịt lợn', cat: 'econ', example: 'Pork is more expensive today.', exampleVi: 'Hôm nay thịt lợn đắt hơn.' },
  { term: 'beef', ipa: '/bif/', viRead: 'bíf', vi: 'thịt bò', cat: 'econ', example: 'Beef costs two hundred forty thousand dong per kilogram.', exampleVi: 'Thịt bò giá 240 nghìn đồng/kg.' },
  { term: 'chicken', ipa: '/ˈtʃɪkən/', viRead: 'chí-kần', vi: 'thịt gà (hoặc con gà)', cat: 'econ', example: 'Chicken is cheaper than beef.', exampleVi: 'Thịt gà rẻ hơn thịt bò.' },
  { term: 'economy', ipa: '/ɪˈkɑnəmi/', viRead: 'i-ca-nờ-mi', vi: 'nền kinh tế', cat: 'econ', example: 'The economy has three industries.', exampleVi: 'Nền kinh tế có ba ngành.' },
  { term: 'industry', ipa: '/ˈɪndəstri/', viRead: 'in-đờ-xờ-tri', vi: 'ngành sản xuất', cat: 'econ', example: 'Each industry needs goods from the others.', exampleVi: 'Mỗi ngành cần hàng hoá của các ngành khác.' },
  { term: 'goods', ipa: '/ɡʊdz/', viRead: 'gút-z', vi: 'hàng hoá', cat: 'econ', example: 'The industry produces goods.', exampleVi: 'Ngành sản xuất hàng hoá.' },
  { term: 'input-output model', ipa: '/ˈɪnpʊt ˈaʊtpʊt ˈmɑdəl/', viRead: 'in-pút ao-pút ma-đồ', vi: 'mô hình input-output (Leontief)', cat: 'econ', example: 'Leontief won a Nobel Prize for the input-output model.', exampleVi: 'Leontief nhận giải Nobel nhờ mô hình input-output.' },
];

// ---------------------------------------------------------------------
// 4b. ĐỌC CÔNG THỨC BẰNG TIẾNG ANH (chỉ hiện khi bật English)
// ---------------------------------------------------------------------
export const FORMULA_READING = [
  { tex: r`3x = 5y`, say: 'three x equals five y', vi: '3x bằng 5y' },
  { tex: r`21x - 2y - 21z = 0`, say: 'twenty-one x minus two y minus twenty-one z equals zero', vi: '21x trừ 2y trừ 21z bằng 0' },
  { tex: r`x + y + z = 16100`, say: 'x plus y plus z equals sixteen thousand one hundred', vi: 'x cộng y cộng z bằng 16 100' },
  { tex: r`20x - 3y - 3z = 0`, say: 'twenty x minus three y minus three z equals zero', vi: '20x trừ 3y trừ 3z bằng 0' },
  { tex: r`\mathrm{6CO_2 + 6H_2O \to C_6H_{12}O_6 + 6O_2}`, say: 'six C O two plus six H two O yields C six H twelve O six plus six O two', vi: '6CO2 cộng 6H2O tạo ra C6H12O6 cộng 6O2' },
  { tex: r`R_1I_1 + R_2I_2 = U`, say: 'R sub one I sub one plus R sub two I sub two equals U', vi: 'R1·I1 cộng R2·I2 bằng U' },
  { tex: r`I_1 = \dfrac{4}{3}\ \text{A}`, say: 'I sub one equals four thirds amperes', vi: 'I1 bằng 4/3 ampe' },
  { tex: r`Q_{S_1} = Q_{D_1}`, say: 'Q sub S sub one equals Q sub D sub one', vi: 'Q cung 1 bằng Q cầu 1' },
  { tex: r`5x - y + z = 310`, say: 'five x minus y plus z equals three hundred ten', vi: '5x trừ y cộng z bằng 310' },
  { tex: r`x_i - a_{i1}x_1 - \cdots - a_{in}x_n = b_i`, say: 'x sub i minus a sub i one x sub one minus dot dot dot minus a sub i n x sub n equals b sub i', vi: 'xi trừ ai1·x1 trừ ... trừ ain·xn bằng bi' },
];

// ---------------------------------------------------------------------
// 4c. CÁC BÀI TOÁN LẬP HỆ TỪNG BƯỚC (canvas 'model' ở Tab 1 mục 1)
//     Mỗi bước: say = câu trong đề · tex = phương trình tương ứng (công thức, không có $)
//     matrix = hệ [a, b, c, d] để mở "Giải bằng Gauss"; vars = tên ẩn
// ---------------------------------------------------------------------
export const MODEL_STEPS = [
  {
    id: 'hd1',
    title: T('Gà giống (HĐ1)', 'Breeding chickens (Activity 1)'),
    unknowns: T(
      r`$x, y, z$: số gà trống, số gà mái, số gà trống cần chuyển sang nuôi lấy thịt ($x, y, z$ là số tự nhiên, $z \le x$).`,
      r`$x, y, z$: number of roosters, number of hens, number of roosters to move to meat production ($x, y, z$ are whole numbers, $z \le x$).`
    ),
    matrix: GA, vars: ['x', 'y', 'z'],
    steps: [
      { say: T('Đàn gà có tổng số 3 000 con.', 'The flock has 3,000 birds in total.'), tex: T(r`x + y = 3000`, r`x + y = 3000`) },
      { say: T('Tỉ lệ giữa gà trống và gà mái là 5 : 3.', 'The rooster-to-hen ratio is 5 : 3.'), tex: T(r`\dfrac{x}{y} = \dfrac{5}{3} \iff 3x - 5y = 0`, r`\dfrac{x}{y} = \dfrac{5}{3} \iff 3x - 5y = 0`) },
      { say: T('Sau khi chuyển z gà trống đi, tỉ lệ trống : mái là 1 : 10,5.', 'After moving z roosters away, the rooster-to-hen ratio is 1 : 10.5.'), tex: T(r`\dfrac{x - z}{y} = \dfrac{1}{10{,}5} \iff 21x - 2y - 21z = 0`, r`\dfrac{x - z}{y} = \dfrac{1}{10.5} \iff 21x - 2y - 21z = 0`) },
    ],
    result: T(
      r`Giải hệ: $x = 1\,875$, $y = 1\,125$, $z = \dfrac{12\,375}{7} \approx 1\,767{,}86$. Vì số con là số nguyên nên cần chuyển khoảng $1\,768$ gà trống đi nuôi lấy thịt.`,
      r`Solving: $x = 1{,}875$, $y = 1{,}125$, $z = \dfrac{12{,}375}{7} \approx 1{,}767.86$. Since birds are whole numbers, about $1{,}768$ roosters should be moved to meat production.`
    ),
  },
  {
    id: 'vd1',
    title: T('Rừng ngập mặn (Ví dụ 1)', 'Mangrove forest (Example 1)'),
    unknowns: T(
      r`$x, y, z$: số cây bần, cây đước, cây mắm trong $1$ ha rừng.`,
      r`$x, y, z$: number of Sonneratia, Rhizophora and Avicennia trees in $1$ ha of forest.`
    ),
    matrix: RUNG, vars: ['x', 'y', 'z'],
    steps: [
      { say: T('100 m² có 161 cây nên 10 000 m² (1 ha) có 16 100 cây.', '100 m² has 161 trees, so 10,000 m² (1 ha) has 16,100 trees.'), tex: T(r`x + y + z = 16100`, r`x + y + z = 16100`) },
      { say: T('Số cây bần bằng 15% tổng số cây mắm và cây đước.', 'The number of Sonneratia trees is 15% of the total of Avicennia and Rhizophora trees.'), tex: T(r`x = \dfrac{15}{100}(y + z) \iff 20x - 3y - 3z = 0`, r`x = \dfrac{15}{100}(y + z) \iff 20x - 3y - 3z = 0`) },
      { say: T('Cây bần 10 kg, cây đước 5 kg, cây mắm 1 kg; sinh khối 87,2 tấn = 87 200 kg.', 'A Sonneratia tree weighs 10 kg, Rhizophora 5 kg, Avicennia 1 kg; biomass 87.2 tonnes = 87,200 kg.'), tex: T(r`10x + 5y + z = 87200`, r`10x + 5y + z = 87200`) },
    ],
    result: T(
      r`Giải hệ: $x = 2\,100$, $y = 13\,050$, $z = 950$. Sinh khối bần $21$ tấn/ha, đước $65{,}25$ tấn/ha, mắm $0{,}95$ tấn/ha.`,
      r`Solving: $x = 2{,}100$, $y = 13{,}050$, $z = 950$. Biomass: Sonneratia $21$ tonnes/ha, Rhizophora $65.25$ tonnes/ha, Avicennia $0.95$ tonnes/ha.`
    ),
  },
  {
    id: 'vd4',
    title: T('Mạch điện (Ví dụ 4)', 'Electric circuit (Example 4)'),
    unknowns: T(
      r`$I_1, I_2, I_3$ (A): cường độ dòng điện mạch chính và hai mạch rẽ; $R_1 = 25\ \Omega$, $R_2 = 36\ \Omega$, $R_3 = 45\ \Omega$, $U = 60\ \text{V}$.`,
      r`$I_1, I_2, I_3$ (A): current in the main circuit and the two branches; $R_1 = 25\ \Omega$, $R_2 = 36\ \Omega$, $R_3 = 45\ \Omega$, $U = 60\ \text{V}$.`
    ),
    matrix: DIEN, vars: ['I_1', 'I_2', 'I_3'],
    steps: [
      { say: T('Dòng mạch chính bằng tổng dòng hai mạch rẽ.', 'The main current equals the sum of the two branch currents.'), tex: T(r`I_1 - I_2 - I_3 = 0`, r`I_1 - I_2 - I_3 = 0`) },
      { say: T('Hiệu điện thế giữa hai đầu đoạn mạch là 60 V.', 'The voltage across the whole circuit is 60 V.'), tex: T(r`R_1I_1 + R_2I_2 = U \iff 25I_1 + 36I_2 = 60`, r`R_1I_1 + R_2I_2 = U \iff 25I_1 + 36I_2 = 60`) },
      { say: T('Hai mạch rẽ song song có cùng hiệu điện thế.', 'The two parallel branches have the same voltage.'), tex: T(r`R_2I_2 - R_3I_3 = 0 \iff 36I_2 - 45I_3 = 0`, r`R_2I_2 - R_3I_3 = 0 \iff 36I_2 - 45I_3 = 0`) },
    ],
    result: T(
      r`Giải hệ: $I_1 = \dfrac{4}{3}\ \text{A}$, $I_2 = \dfrac{20}{27}\ \text{A}$, $I_3 = \dfrac{16}{27}\ \text{A}$.`,
      r`Solving: $I_1 = \dfrac{4}{3}\ \text{A}$, $I_2 = \dfrac{20}{27}\ \text{A}$, $I_3 = \dfrac{16}{27}\ \text{A}$.`
    ),
  },
  {
    id: 'vd5',
    title: T('Cân bằng cung – cầu (Ví dụ 5)', 'Supply–demand equilibrium (Example 5)'),
    unknowns: T(
      r`$x, y, z$ (nghìn đồng/kg): giá thịt lợn, thịt bò, thịt gà.`,
      r`$x, y, z$ (thousand VND/kg): prices of pork, beef and chicken.`
    ),
    matrix: CC5, vars: ['x', 'y', 'z'],
    steps: [
      { say: T('Thịt lợn: cung = cầu, $-120 + 2x = 190 - 3x + y - z$.', 'Pork: supply = demand, $-120 + 2x = 190 - 3x + y - z$.'), tex: T(r`5x - y + z = 310`, r`5x - y + z = 310`) },
      { say: T('Thịt bò: cung = cầu, $-200 + 2y = 440 + 2x - y - z$.', 'Beef: supply = demand, $-200 + 2y = 440 + 2x - y - z$.'), tex: T(r`2x - 3y - z = -640`, r`2x - 3y - z = -640`) },
      { say: T('Thịt gà: cung = cầu, $-210 + 3z = 260 - x - 2y + 4z$.', 'Chicken: supply = demand, $-210 + 3z = 260 - x - 2y + 4z$.'), tex: T(r`x + 2y - z = 470`, r`x + 2y - z = 470`) },
    ],
    result: T(
      r`Giải hệ: $(x; y; z) = (90; 240; 100)$. Giá hợp lí nhất: thịt lợn $90$, thịt bò $240$, thịt gà $100$ (nghìn đồng/kg).`,
      r`Solving: $(x; y; z) = (90; 240; 100)$. Most reasonable prices: pork $90$, beef $240$, chicken $100$ (thousand VND/kg).`
    ),
  },
];

// ---------------------------------------------------------------------
// 5. SGK TƯƠNG TÁC (Tab 3) – theo đúng thứ tự trang 15 → 22
//    pageEnd: bài kéo sang trang kế (hiển thị "Trang 17–18")
//    hint: mỗi DÒNG là một bước gợi ý · solution: mỗi dòng là một bước/ý
//    teacherNote: ghi chú cho giáo viên – KHÔNG hiển thị cho học sinh
// ---------------------------------------------------------------------
export type SgkItem = {
  id: string; page: number; pageEnd?: number; sectionId: string;
  kind: 'khoi-dong' | 'hd' | 'vd' | 'lt' | 'vdung' | 'bt' | 'doc';
  level: Level; name: Bi; problem: Bi; hint: Bi; solution: Bi;
  plots?: Plot[]; teacherNote?: string;
};

export const SGK_ITEMS: SgkItem[] = [
  {
    id: 'hd1', page: 15, sectionId: 'muc-1', kind: 'hd', level: 'standard',
    name: T('HĐ1 – Bài toán sản xuất gà giống', 'Activity 1 – The breeding chicken problem'),
    problem: T(
      LESSON_META.openingQuestion.vi + r`
Gọi $x, y, z$ lần lượt là số gà trống, số gà mái, số gà trống cần chuyển sang mục đích nuôi lấy thịt trong đàn gà.
a) Điều kiện của $x, y$ và $z$ là gì?
b) Từ giả thiết của bài toán, hãy tìm ba phương trình bậc nhất ràng buộc $x$, $y$ và $z$, từ đó có một hệ phương trình bậc nhất ba ẩn.
c) Giải hệ phương trình bậc nhất thu được. Từ đó đưa ra câu trả lời cho bài toán.`,
      LESSON_META.openingQuestion.en + r`
Let $x, y, z$ be the number of roosters, the number of hens, and the number of roosters to be moved to meat production in the flock.
a) What are the conditions on $x, y$ and $z$?
b) From the hypotheses of the problem, find three linear equations relating $x$, $y$ and $z$, thus obtaining a linear system in three unknowns.
c) Solve the system obtained. Hence answer the problem.`
    ),
    hint: T(
      r`a) $x, y, z$ là số con nên là số tự nhiên; số gà trống chuyển đi không vượt quá số gà trống hiện có: $z \le x$.
b) Phương trình 1: tổng đàn gà $x + y = 3000$.
b) Phương trình 2: tỉ lệ $x : y = 5 : 3$ nghĩa là $\dfrac{x}{y} = \dfrac{5}{3}$, tức $3x = 5y$.
b) Phương trình 3: sau khi chuyển $z$ con, số gà trống còn lại là $x - z$ và $(x - z) : y = 1 : 10{,}5$, tức $10{,}5(x - z) = y$; nhân hai vế với $2$ để bỏ số thập phân.
c) Giải hệ bằng phương pháp Gauss: tìm $x, y$ từ hai phương trình đầu rồi tìm $z$.`,
      r`a) $x, y, z$ are counts, so they are whole numbers; the number of roosters moved cannot exceed the number of roosters: $z \le x$.
b) Equation 1: the flock total is $x + y = 3000$.
b) Equation 2: the ratio $x : y = 5 : 3$ means $\dfrac{x}{y} = \dfrac{5}{3}$, i.e. $3x = 5y$.
b) Equation 3: after moving $z$ birds, $x - z$ roosters remain and $(x - z) : y = 1 : 10.5$, i.e. $10.5(x - z) = y$; multiply both sides by $2$ to clear the decimal.
c) Solve by Gaussian elimination: find $x, y$ from the first two equations, then $z$.`
    ),
    solution: T(
      r`a) $x, y, z$ là các số tự nhiên và $z \le x$ (không thể chuyển nhiều hơn số gà trống hiện có).
b) Tổng đàn gà: $x + y = 3000$. Tỉ lệ gà trống : gà mái là $5 : 3$ nên $3x = 5y$ hay $3x - 5y = 0$. Sau khi chuyển $z$ gà trống, tỉ lệ $(x - z) : y = 1 : 10{,}5$ nên $21(x - z) = 2y$ hay $21x - 2y - 21z = 0$. Ta được hệ bậc nhất ba ẩn: ${sv(GA)}
c) Nhân phương trình thứ nhất với $(-3)$ rồi cộng phương trình thứ hai: ${sv([[1, 1, 0, 3000], [0, -8, 0, -9000], [21, -2, -21, 0]])}
Suy ra $y = 1125$, $x = 3000 - 1125 = 1875$. Thay vào phương trình thứ ba: $21 \cdot 1875 - 2 \cdot 1125 - 21z = 0$, tức $39375 - 2250 = 21z$ nên $z = \dfrac{37125}{21} = \dfrac{12375}{7} \approx 1767{,}86$.
Vì số con là số nguyên nên cần chuyển khoảng $1768$ gà trống sang nuôi lấy thịt (khi đó còn $1875 - 1768 = 107$ gà trống, tỉ lệ trống : mái $\approx 1 : 10{,}51$, rất sát $1 : 10{,}5$).`,
      r`a) $x, y, z$ are whole numbers and $z \le x$ (we cannot move more roosters than there are).
b) Flock total: $x + y = 3000$. The rooster-to-hen ratio is $5 : 3$, so $3x = 5y$, i.e. $3x - 5y = 0$. After moving $z$ roosters, $(x - z) : y = 1 : 10.5$, so $21(x - z) = 2y$, i.e. $21x - 2y - 21z = 0$. We get a linear system in three unknowns: ${se(GA)}
c) Multiply the first equation by $(-3)$ and add to the second: ${se([[1, 1, 0, 3000], [0, -8, 0, -9000], [21, -2, -21, 0]])}
So $y = 1125$, $x = 3000 - 1125 = 1875$. Substitute into the third equation: $21 \cdot 1875 - 2 \cdot 1125 - 21z = 0$, i.e. $39375 - 2250 = 21z$, so $z = \dfrac{37125}{21} = \dfrac{12375}{7} \approx 1767.86$.
Since birds are whole numbers, about $1768$ roosters should be moved to meat production (then $1875 - 1768 = 107$ roosters remain, a rooster-to-hen ratio of about $1 : 10.51$, very close to $1 : 10.5$).`
    ),
    teacherNote: 'Nghiệm z không nguyên nên phải làm tròn; trang 15 chỉ có đề, nên đối chiếu với đáp án trong sách giáo viên (cách làm tròn có thể được trình bày khác).',
  },
  {
    id: 'vd1', page: 16, sectionId: 'muc-1', kind: 'vd', level: 'standard',
    name: T('Ví dụ 1 – Rừng ngập mặn', 'Example 1 – Mangrove forest'),
    problem: T(
      r`Một khu rừng ngập mặn có diện tích là $1$ ha. Bằng kĩ thuật viễn thám, người ta ước lượng sinh khối trên mặt đất của rừng này là $87{,}2$ tấn/ha. Người ta đếm được trong các ô tiêu chuẩn $100\ \text{m}^2$ có tổng số $161$ cây, trong đó số cây bần bằng $15\%$ tổng số cây mắm và cây đước. Khối lượng trung bình của một cây bần là $10$ kg, cây đước là $5$ kg và cây mắm là $1$ kg. Hãy tính sinh khối của từng loài trên $1$ ha rừng.`,
      r`A mangrove forest has an area of $1$ ha. Using remote sensing, its above-ground biomass is estimated at $87.2$ tonnes/ha. In standard plots of $100\ \text{m}^2$ the total count is $161$ trees, where the number of Sonneratia trees equals $15\%$ of the total number of Avicennia and Rhizophora trees. The average mass of one Sonneratia tree is $10$ kg, of a Rhizophora tree $5$ kg and of an Avicennia tree $1$ kg. Compute the biomass of each species on $1$ ha of forest.`
    ),
    hint: T(
      r`Đổi đơn vị: $87{,}2$ tấn $= 87\,200$ kg; $1$ ha $= 10\,000\ \text{m}^2$.
Gọi $x, y, z$ là số cây bần, đước, mắm trong $1$ ha. Số cây trên $1$ ha là $161 \cdot \dfrac{10\,000}{100}$.
“Bần bằng $15\%$ tổng đước và mắm”: $x = \dfrac{15}{100}(y + z)$; nhân hai vế với $100$.
Khối lượng: $10x + 5y + z = 87\,200$.
Giải hệ bằng máy tính cầm tay rồi tính sinh khối từng loài: $10x$, $5y$, $z$.`,
      r`Convert units: $87.2$ tonnes $= 87{,}200$ kg; $1$ ha $= 10{,}000\ \text{m}^2$.
Let $x, y, z$ be the numbers of Sonneratia, Rhizophora and Avicennia trees in $1$ ha. The number of trees per $1$ ha is $161 \cdot \dfrac{10{,}000}{100}$.
“Sonneratia is $15\%$ of Rhizophora plus Avicennia”: $x = \dfrac{15}{100}(y + z)$; multiply both sides by $100$.
Mass: $10x + 5y + z = 87{,}200$.
Solve the system with the calculator, then compute each species’ biomass: $10x$, $5y$, $z$.`
    ),
    solution: T(
      r`Đổi: $87{,}2$ tấn $= 87\,200$ kg; $1$ ha $= 10\,000\ \text{m}^2$.
Gọi $x, y, z$ theo thứ tự là số cây bần, cây đước và cây mắm trong $1$ ha rừng ngập mặn nói trên.
$100\ \text{m}^2$ có tổng số $161$ cây nên $10\,000\ \text{m}^2$ có số cây là $161 \cdot \dfrac{10\,000}{100} = 16\,100$. Do đó $x + y + z = 16\,100$.
Số cây bần bằng $15\%$ tổng số cây mắm và cây đước nên $x = \dfrac{15}{100}(y + z)$ hay $20x - 3y - 3z = 0$.
Khối lượng trung bình của một cây bần là $10$ kg, cây đước là $5$ kg và cây mắm là $1$ kg nên $10x + 5y + z = 87\,200$.
Vậy theo bài ra ta có hệ phương trình: ${sv(RUNG)}
Dùng máy tính cầm tay giải hệ ta được $x = 2\,100$, $y = 13\,050$, $z = 950$.
Vậy sinh khối bần là $10x = 21\,000$ kg/ha $= 21$ tấn/ha; sinh khối đước là $5y = 65\,250$ kg/ha $= 65{,}25$ tấn/ha và sinh khối mắm là $z = 950$ kg/ha $= 0{,}95$ tấn/ha.
(Kiểm tra: $21 + 65{,}25 + 0{,}95 = 87{,}2$ tấn/ha.)`,
      r`Convert: $87.2$ tonnes $= 87{,}200$ kg; $1$ ha $= 10{,}000\ \text{m}^2$.
Let $x, y, z$ be the numbers of Sonneratia, Rhizophora and Avicennia trees in $1$ ha of this mangrove forest.
$100\ \text{m}^2$ has $161$ trees, so $10{,}000\ \text{m}^2$ has $161 \cdot \dfrac{10{,}000}{100} = 16{,}100$ trees. Hence $x + y + z = 16{,}100$.
The number of Sonneratia trees is $15\%$ of the total of Avicennia and Rhizophora trees, so $x = \dfrac{15}{100}(y + z)$, i.e. $20x - 3y - 3z = 0$.
The average mass is $10$ kg for Sonneratia, $5$ kg for Rhizophora and $1$ kg for Avicennia, so $10x + 5y + z = 87{,}200$.
So we have the system: ${se(RUNG)}
Using the calculator we get $x = 2{,}100$, $y = 13{,}050$, $z = 950$.
So the Sonneratia biomass is $10x = 21{,}000$ kg/ha $= 21$ tonnes/ha; Rhizophora is $5y = 65{,}250$ kg/ha $= 65.25$ tonnes/ha and Avicennia is $z = 950$ kg/ha $= 0.95$ tonnes/ha.
(Check: $21 + 65.25 + 0.95 = 87.2$ tonnes/ha.)`
    ),
  },
  {
    id: 'vd2', page: 17, sectionId: 'muc-2', kind: 'vd', level: 'basic',
    name: T('Ví dụ 2 – Cân bằng H₂ + O₂ → H₂O', 'Example 2 – Balancing H₂ + O₂ → H₂O'),
    problem: T(
      r`Cân bằng phương trình phản ứng hoá học $\mathrm{H_2 + O_2 \xrightarrow{t^{\circ}} H_2O}$.`,
      r`Balance the chemical reaction equation $\mathrm{H_2 + O_2 \xrightarrow{t^{\circ}} H_2O}$.`
    ),
    hint: T(
      r`Đặt hệ số: $x\,\mathrm{H_2} + y\,\mathrm{O_2} \to z\,\mathrm{H_2O}$.
Đếm nguyên tử hydrogen ở hai vế: vế trái $2x$, vế phải $2z$.
Đếm nguyên tử oxygen ở hai vế: vế trái $2y$, vế phải $z$.
Hệ có vô số nghiệm: chọn nghiệm nguyên dương nhỏ nhất (cho $y = 1$).`,
      r`Put coefficients: $x\,\mathrm{H_2} + y\,\mathrm{O_2} \to z\,\mathrm{H_2O}$.
Count hydrogen atoms on both sides: left $2x$, right $2z$.
Count oxygen atoms on both sides: left $2y$, right $z$.
The system has infinitely many solutions: choose the smallest positive integer solution (take $y = 1$).`
    ),
    solution: T(
      r`Giả sử $x, y, z$ là ba số nguyên dương thoả mãn cân bằng phản ứng $x\,\mathrm{H_2} + y\,\mathrm{O_2} \xrightarrow{t^{\circ}} z\,\mathrm{H_2O}$.
Vì số nguyên tử hydrogen và oxygen ở hai vế phải bằng nhau nên ta có hệ: ${svr(['2x = 2z', '2y = z'])} hay $x = z = 2y$.
Về mặt toán học, hệ này có vô số nghiệm, tuy nhiên người ta thường chọn bộ nghiệm nguyên dương nhỏ nhất. Cụ thể, chọn $y = 1$ ta được $x = z = 2$.
Từ đó ta được phương trình cân bằng $\mathrm{2H_2 + O_2 \xrightarrow{t^{\circ}} 2H_2O}$.`,
      r`Suppose $x, y, z$ are three positive integers that balance the reaction $x\,\mathrm{H_2} + y\,\mathrm{O_2} \xrightarrow{t^{\circ}} z\,\mathrm{H_2O}$.
Since the numbers of hydrogen and oxygen atoms on both sides must be equal, we get the system: ${svr(['2x = 2z', '2y = z'])} i.e. $x = z = 2y$.
Mathematically this system has infinitely many solutions, but people usually choose the smallest positive integer solution. Specifically, choosing $y = 1$ gives $x = z = 2$.
So the balanced equation is $\mathrm{2H_2 + O_2 \xrightarrow{t^{\circ}} 2H_2O}$.`
    ),
  },
  {
    id: 'vd3', page: 17, pageEnd: 18, sectionId: 'muc-2', kind: 'vd', level: 'standard',
    name: T('Ví dụ 3 – Phản ứng quang hợp', 'Example 3 – The photosynthesis reaction'),
    problem: T(
      r`Cân bằng phương trình phản ứng quang hợp (dưới điều kiện ánh sáng và chất diệp lục): $\mathrm{CO_2 + H_2O \to C_6H_{12}O_6 + O_2}$.`,
      r`Balance the photosynthesis reaction equation (under light and chlorophyll): $\mathrm{CO_2 + H_2O \to C_6H_{12}O_6 + O_2}$.`
    ),
    hint: T(
      r`Đặt $x\,\mathrm{CO_2} + y\,\mathrm{H_2O} \to z\,\mathrm{C_6H_{12}O_6} + t\,\mathrm{O_2}$ (bốn ẩn).
Carbon: $x = 6z$. Hydrogen: $2y = 12z$. Oxygen: $2x + y = 6z + 2t$.
Chia cả ba phương trình cho $t$ rồi đặt $X = \dfrac{x}{t}$, $Y = \dfrac{y}{t}$, $Z = \dfrac{z}{t}$ để có hệ bậc nhất ba ẩn.
Giải bằng máy tính cầm tay, rồi chọn $z = 1$.`,
      r`Write $x\,\mathrm{CO_2} + y\,\mathrm{H_2O} \to z\,\mathrm{C_6H_{12}O_6} + t\,\mathrm{O_2}$ (four unknowns).
Carbon: $x = 6z$. Hydrogen: $2y = 12z$. Oxygen: $2x + y = 6z + 2t$.
Divide all three equations by $t$ and set $X = \dfrac{x}{t}$, $Y = \dfrac{y}{t}$, $Z = \dfrac{z}{t}$ to get a linear system in three unknowns.
Solve with the calculator, then choose $z = 1$.`
    ),
    solution: T(
      r`Giả sử $x, y, z, t$ là bốn số nguyên dương thoả mãn cân bằng phản ứng $x\,\mathrm{CO_2} + y\,\mathrm{H_2O} \to z\,\mathrm{C_6H_{12}O_6} + t\,\mathrm{O_2}$.
Vì số nguyên tử carbon, hydrogen và oxygen ở hai vế phải bằng nhau nên ta có hệ: ${svr(['x = 6z', '2y = 12z', '2x + y = 6z + 2t'])}
Chia hai vế mỗi phương trình cho $t$ rồi đặt $X = \dfrac{x}{t}$, $Y = \dfrac{y}{t}$, $Z = \dfrac{z}{t}$, ta được hệ phương trình bậc nhất ba ẩn: ${svr(['X - 6Z = 0', 'Y - 6Z = 0', '2X + Y - 6Z = 2'])}
Dùng máy tính cầm tay giải hệ sau cùng, ta được $X = 1$, $Y = 1$, $Z = \dfrac{1}{6}$. Từ đây suy ra $x = y = t = 6z$.
Chọn $z = 1$ ta được $x = y = t = 6$. Từ đó ta được phương trình cân bằng $\mathrm{6CO_2 + 6H_2O \to C_6H_{12}O_6 + 6O_2}$.
(Kiểm tra: carbon $6 = 6$; hydrogen $12 = 12$; oxygen $12 + 6 = 6 + 12$.)`,
      r`Suppose $x, y, z, t$ are four positive integers that balance $x\,\mathrm{CO_2} + y\,\mathrm{H_2O} \to z\,\mathrm{C_6H_{12}O_6} + t\,\mathrm{O_2}$.
Since the numbers of carbon, hydrogen and oxygen atoms on both sides must be equal, we get: ${svr(['x = 6z', '2y = 12z', '2x + y = 6z + 2t'])}
Divide both sides of each equation by $t$ and set $X = \dfrac{x}{t}$, $Y = \dfrac{y}{t}$, $Z = \dfrac{z}{t}$ to obtain a linear system in three unknowns: ${svr(['X - 6Z = 0', 'Y - 6Z = 0', '2X + Y - 6Z = 2'])}
Solving the last system with the calculator gives $X = 1$, $Y = 1$, $Z = \dfrac{1}{6}$. Hence $x = y = t = 6z$.
Choosing $z = 1$ gives $x = y = t = 6$. So the balanced equation is $\mathrm{6CO_2 + 6H_2O \to C_6H_{12}O_6 + 6O_2}$.
(Check: carbon $6 = 6$; hydrogen $12 = 12$; oxygen $12 + 6 = 6 + 12$.)`
    ),
  },
  {
    id: 'vd4', page: 18, sectionId: 'muc-3', kind: 'vd', level: 'standard',
    name: T('Ví dụ 4 – Tính cường độ dòng điện', 'Example 4 – Computing electric current'),
    problem: T(
      r`Cho đoạn mạch như Hình 1.1 (điện trở $R_1$ nối tiếp với $R_2$, $R_3$ mắc song song). Biết $R_1 = 25\ \Omega$, $R_2 = 36\ \Omega$, $R_3 = 45\ \Omega$ và hiệu điện thế giữa hai đầu đoạn mạch $U = 60\ \text{V}$. Gọi $I_1$ là cường độ dòng điện của mạch chính, $I_2$ và $I_3$ là cường độ dòng điện mạch rẽ. Tính $I_1$, $I_2$ và $I_3$.`,
      r`Consider the circuit of Figure 1.1 (resistor $R_1$ in series with $R_2$ and $R_3$ in parallel). Given $R_1 = 25\ \Omega$, $R_2 = 36\ \Omega$, $R_3 = 45\ \Omega$ and the voltage across the circuit $U = 60\ \text{V}$. Let $I_1$ be the current in the main circuit, and $I_2$, $I_3$ the currents in the branches. Find $I_1$, $I_2$ and $I_3$.`
    ),
    hint: T(
      r`Dòng mạch chính bằng tổng dòng hai mạch rẽ: $I_1 - I_2 - I_3 = 0$.
Hiệu điện thế: $R_1I_1 + R_2I_2 = U$ với số liệu: $25I_1 + 36I_2 = 60$.
Hai mạch rẽ song song có cùng hiệu điện thế: $R_2I_2 = R_3I_3$, tức $36I_2 - 45I_3 = 0$.
Giải hệ bằng máy tính cầm tay (hoặc Gauss: thế $I_1$ từ phương trình đầu).`,
      r`The main current equals the sum of the branch currents: $I_1 - I_2 - I_3 = 0$.
Voltage: $R_1I_1 + R_2I_2 = U$ with the data: $25I_1 + 36I_2 = 60$.
Two parallel branches have the same voltage: $R_2I_2 = R_3I_3$, i.e. $36I_2 - 45I_3 = 0$.
Solve with the calculator (or Gauss: eliminate $I_1$ using the first equation).`
    ),
    solution: T(
      r`Từ sơ đồ mạch điện, ta thấy $I_1$, $I_2$ và $I_3$ là nghiệm của hệ phương trình: ${svr(['I_1 - I_2 - I_3 = 0', 'R_1I_1 + R_2I_2 = U', 'R_2I_2 - R_3I_3 = 0'])} hay ${sv(DIEN, IV)}
Dùng máy tính cầm tay giải hệ, ta được $I_1 = \dfrac{4}{3}\ \text{A}$, $I_2 = \dfrac{20}{27}\ \text{A}$ và $I_3 = \dfrac{16}{27}\ \text{A}$.
Kiểm tra bằng Gauss: nhân phương trình thứ nhất với $(-25)$ rồi cộng phương trình thứ hai: ${sv([[1, -1, -1, 0], [0, 61, 25, 60], [0, 36, -45, 0]], IV)}
Nhân phương trình thứ hai với $36$, phương trình thứ ba với $(-61)$ rồi cộng: $3645I_3 = 2160$ nên $I_3 = \dfrac{16}{27}$. Từ $36I_2 = 45I_3$ có $I_2 = \dfrac{20}{27}$, và $I_1 = I_2 + I_3 = \dfrac{36}{27} = \dfrac{4}{3}$.`,
      r`From the circuit diagram, $I_1$, $I_2$ and $I_3$ are the solution of the system: ${svr(['I_1 - I_2 - I_3 = 0', 'R_1I_1 + R_2I_2 = U', 'R_2I_2 - R_3I_3 = 0'])} that is ${se(DIEN, IV)}
Using the calculator we get $I_1 = \dfrac{4}{3}\ \text{A}$, $I_2 = \dfrac{20}{27}\ \text{A}$ and $I_3 = \dfrac{16}{27}\ \text{A}$.
Check by Gauss: multiply the first equation by $(-25)$ and add to the second: ${se([[1, -1, -1, 0], [0, 61, 25, 60], [0, 36, -45, 0]], IV)}
Multiply the second equation by $36$ and the third by $(-61)$ and add: $3645I_3 = 2160$, so $I_3 = \dfrac{16}{27}$. From $36I_2 = 45I_3$, $I_2 = \dfrac{20}{27}$, and $I_1 = I_2 + I_3 = \dfrac{36}{27} = \dfrac{4}{3}$.`
    ),
    teacherNote: 'Hình 1.1: I1 qua R1, rồi rẽ thành hai nhánh R2 (dòng I2) và R3 (dòng I3) mắc song song, hai đầu đoạn mạch có hiệu điện thế U.',
  },
  {
    id: 'lt1', page: 18, sectionId: 'muc-2', kind: 'lt', level: 'standard',
    name: T('Luyện tập 1 – Đốt cháy octane', 'Practice 1 – Burning octane'),
    problem: T(
      r`Cân bằng phương trình phản ứng hoá học đốt cháy octane trong oxygen: $\mathrm{C_8H_{18} + O_2 \to CO_2 + H_2O}$.`,
      r`Balance the chemical reaction equation for burning octane in oxygen: $\mathrm{C_8H_{18} + O_2 \to CO_2 + H_2O}$.`
    ),
    hint: T(
      r`Đặt $x\,\mathrm{C_8H_{18}} + y\,\mathrm{O_2} \to z\,\mathrm{CO_2} + t\,\mathrm{H_2O}$.
Carbon: $8x = z$. Hydrogen: $18x = 2t$. Oxygen: $2y = 2z + t$.
Biểu diễn $z, t, y$ theo $x$, rồi chọn $x$ nhỏ nhất để cả bốn hệ số đều nguyên dương.`,
      r`Write $x\,\mathrm{C_8H_{18}} + y\,\mathrm{O_2} \to z\,\mathrm{CO_2} + t\,\mathrm{H_2O}$.
Carbon: $8x = z$. Hydrogen: $18x = 2t$. Oxygen: $2y = 2z + t$.
Express $z, t, y$ in terms of $x$, then choose the smallest $x$ that makes all four coefficients positive integers.`
    ),
    solution: T(
      r`Giả sử $x, y, z, t$ là các số nguyên dương thoả mãn $x\,\mathrm{C_8H_{18}} + y\,\mathrm{O_2} \to z\,\mathrm{CO_2} + t\,\mathrm{H_2O}$.
Số nguyên tử carbon, hydrogen, oxygen ở hai vế bằng nhau nên: ${svr(['8x = z', '18x = 2t', '2y = 2z + t'])}
Từ đó $z = 8x$, $t = 9x$ và $2y = 16x + 9x = 25x$ nên $y = \dfrac{25}{2}x$.
Để $y$ nguyên dương nhỏ nhất, chọn $x = 2$: $y = 25$, $z = 16$, $t = 18$.
Phương trình cân bằng: $\mathrm{2C_8H_{18} + 25O_2 \to 16CO_2 + 18H_2O}$.`,
      r`Suppose $x, y, z, t$ are positive integers satisfying $x\,\mathrm{C_8H_{18}} + y\,\mathrm{O_2} \to z\,\mathrm{CO_2} + t\,\mathrm{H_2O}$.
The numbers of carbon, hydrogen and oxygen atoms on both sides are equal, so: ${svr(['8x = z', '18x = 2t', '2y = 2z + t'])}
Hence $z = 8x$, $t = 9x$ and $2y = 16x + 9x = 25x$, so $y = \dfrac{25}{2}x$.
For the smallest positive integer $y$, choose $x = 2$: $y = 25$, $z = 16$, $t = 18$.
Balanced equation: $\mathrm{2C_8H_{18} + 25O_2 \to 16CO_2 + 18H_2O}$.`
    ),
  },
  {
    id: 'hd2', page: 18, pageEnd: 19, sectionId: 'muc-4', kind: 'hd', level: 'basic',
    name: T('HĐ2 – Mức giá cân bằng cung – cầu', 'Activity 2 – The equilibrium prices'),
    problem: T(
      r`Kí hiệu $x, y, z$ lần lượt là giá của $1$ kg thịt lợn, $1$ kg thịt bò và $1$ kg thịt gà, ở đây $x, y, z > 0$ và đơn vị là nghìn đồng. Kí hiệu:
$Q_{S_1}$ là lượng thịt lợn mà người bán chấp thuận bán với giá $x$.
$Q_{S_2}$ là lượng thịt bò mà người bán chấp thuận bán với giá $y$.
$Q_{S_3}$ là lượng thịt gà mà người bán chấp thuận bán với giá $z$.
$Q_{D_1}$ là lượng thịt lợn mà người mua chấp thuận mua với giá $x$.
$Q_{D_2}$ là lượng thịt bò mà người mua chấp thuận mua với giá $y$.
$Q_{D_3}$ là lượng thịt gà mà người mua chấp thuận mua với giá $z$.
a) Mức giá thịt lợn $x$, thịt bò $y$ và thịt gà $z$ phải thoả mãn điều kiện gì để người bán và người mua cùng hài lòng, tức là mức giá hợp lí nhất?
b) Viết hệ phương trình ràng buộc giữa $x, y, z$ để người bán và người mua cùng hài lòng.`,
      r`Let $x, y, z$ be the prices of $1$ kg of pork, $1$ kg of beef and $1$ kg of chicken, with $x, y, z > 0$ in thousand VND. Notation:
$Q_{S_1}$ is the quantity of pork sellers agree to sell at price $x$.
$Q_{S_2}$ is the quantity of beef sellers agree to sell at price $y$.
$Q_{S_3}$ is the quantity of chicken sellers agree to sell at price $z$.
$Q_{D_1}$ is the quantity of pork buyers agree to buy at price $x$.
$Q_{D_2}$ is the quantity of beef buyers agree to buy at price $y$.
$Q_{D_3}$ is the quantity of chicken buyers agree to buy at price $z$.
a) What condition must the prices of pork $x$, beef $y$ and chicken $z$ satisfy so that sellers and buyers are both satisfied, i.e. the most reasonable prices?
b) Write the system of equations relating $x, y, z$ so that sellers and buyers are both satisfied.`
    ),
    hint: T(
      r`Người bán hài lòng khi bán hết lượng họ muốn bán; người mua hài lòng khi mua đủ lượng họ muốn mua.
Điều đó chỉ xảy ra khi “lượng bán” và “lượng mua” của mỗi mặt hàng bằng nhau.
Viết một đẳng thức cho thịt lợn, một cho thịt bò, một cho thịt gà.`,
      r`Sellers are satisfied when they sell the amount they want to sell; buyers are satisfied when they buy the amount they want to buy.
That happens only when the “quantity sold” and the “quantity bought” of each good are equal.
Write one equality for pork, one for beef and one for chicken.`
    ),
    solution: T(
      r`a) Người bán và người mua cùng hài lòng khi lượng cung bằng lượng cầu ở mỗi mặt hàng: lượng thịt lợn người bán chấp thuận bán bằng lượng thịt lợn người mua chấp thuận mua (với giá $x$), và tương tự với thịt bò (giá $y$) và thịt gà (giá $z$).
b) Hệ phương trình ràng buộc: ${svr(['Q_{S_1} = Q_{D_1}', 'Q_{S_2} = Q_{D_2}', 'Q_{S_3} = Q_{D_3}'])}
Trong kinh tế học: các hàm $Q_{S_1}, Q_{S_2}, Q_{S_3}$ là hàm cung (supply function); các hàm $Q_{D_1}, Q_{D_2}, Q_{D_3}$ là hàm cầu (demand function); hệ trên gọi là hệ phương trình cân bằng cung – cầu.`,
      r`a) Sellers and buyers are both satisfied when supply equals demand for each good: the quantity of pork sellers agree to sell equals the quantity buyers agree to buy (at price $x$), and similarly for beef (price $y$) and chicken (price $z$).
b) The system: ${svr(['Q_{S_1} = Q_{D_1}', 'Q_{S_2} = Q_{D_2}', 'Q_{S_3} = Q_{D_3}'])}
In economics: $Q_{S_1}, Q_{S_2}, Q_{S_3}$ are supply functions; $Q_{D_1}, Q_{D_2}, Q_{D_3}$ are demand functions; the system above is called the supply–demand equilibrium system.`
    ),
  },
  {
    id: 'vd5', page: 19, sectionId: 'muc-4', kind: 'vd', level: 'standard',
    name: T('Ví dụ 5 – Hệ phương trình cân bằng cung – cầu', 'Example 5 – A supply–demand equilibrium system'),
    problem: T(
      r`Cho biết:
Hàm cung thịt lợn là $Q_{S_1} = -120 + 2x$; hàm cầu thịt lợn là $Q_{D_1} = 190 - 3x + y - z$.
Hàm cung thịt bò là $Q_{S_2} = -200 + 2y$; hàm cầu thịt bò là $Q_{D_2} = 440 + 2x - y - z$.
Hàm cung thịt gà là $Q_{S_3} = -210 + 3z$; hàm cầu thịt gà là $Q_{D_3} = 260 - x - 2y + 4z$.
Hãy giải hệ phương trình cân bằng cung – cầu.`,
      r`Given:
Pork supply function $Q_{S_1} = -120 + 2x$; pork demand function $Q_{D_1} = 190 - 3x + y - z$.
Beef supply function $Q_{S_2} = -200 + 2y$; beef demand function $Q_{D_2} = 440 + 2x - y - z$.
Chicken supply function $Q_{S_3} = -210 + 3z$; chicken demand function $Q_{D_3} = 260 - x - 2y + 4z$.
Solve the supply–demand equilibrium system.`
    ),
    hint: T(
      r`Cho cung bằng cầu ở từng mặt hàng: $Q_{S_1} = Q_{D_1}$, $Q_{S_2} = Q_{D_2}$, $Q_{S_3} = Q_{D_3}$.
Chuyển tất cả ẩn sang vế trái, số hạng tự do sang vế phải để được dạng $ax + by + cz = d$.
Ví dụ thịt lợn: $-120 + 2x = 190 - 3x + y - z$ cho $5x - y + z = 310$.
Giải hệ ba phương trình bằng Gauss hoặc máy tính cầm tay.`,
      r`Set supply equal to demand for each good: $Q_{S_1} = Q_{D_1}$, $Q_{S_2} = Q_{D_2}$, $Q_{S_3} = Q_{D_3}$.
Move all unknowns to the left side and the constants to the right to get the form $ax + by + cz = d$.
For pork: $-120 + 2x = 190 - 3x + y - z$ gives $5x - y + z = 310$.
Solve the three equations by Gauss or with the calculator.`
    ),
    solution: T(
      r`Hệ phương trình cân bằng cung – cầu là: ${svr(['-120 + 2x = 190 - 3x + y - z', '-200 + 2y = 440 + 2x - y - z', '-210 + 3z = 260 - x - 2y + 4z'])}
Thu gọn ta được hệ phương trình: ${sv(CC5)}
Dùng máy tính cầm tay giải hệ, ta được $x = 90$, $y = 240$, $z = 100$.
Vậy giá thịt lợn $90$ nghìn đồng/kg, thịt bò $240$ nghìn đồng/kg và thịt gà $100$ nghìn đồng/kg là giá bán hợp lí nhất.
Kiểm tra bằng Gauss: đổi chỗ phương trình thứ nhất và thứ ba, rồi khử $x$: ${sv([[1, 2, -1, 470], [0, -7, 1, -1580], [0, -11, 6, -2040]])}
Nhân phương trình thứ hai với $11$, phương trình thứ ba với $(-7)$ rồi cộng: $-31z = -3100$ nên $z = 100$; $-7y + 100 = -1580$ nên $y = 240$; $x = 470 - 480 + 100 = 90$.
Chú ý: Trong thực tế, thị trường hàng hoá rất phức tạp vì có nhiều mặt hàng; hệ phương trình cân bằng cung – cầu là hệ nhiều ẩn, nhiều phương trình nên rất khó giải. Giá cả còn phụ thuộc nhiều yếu tố khác chứ không chỉ là quan hệ cung – cầu.`,
      r`The supply–demand equilibrium system is: ${svr(['-120 + 2x = 190 - 3x + y - z', '-200 + 2y = 440 + 2x - y - z', '-210 + 3z = 260 - x - 2y + 4z'])}
Simplifying gives the system: ${se(CC5)}
Using the calculator we get $x = 90$, $y = 240$, $z = 100$.
So pork at $90$ thousand VND/kg, beef at $240$ thousand VND/kg and chicken at $100$ thousand VND/kg are the most reasonable selling prices.
Check by Gauss: swap the first and third equations, then eliminate $x$: ${se([[1, 2, -1, 470], [0, -7, 1, -1580], [0, -11, 6, -2040]])}
Multiply the second equation by $11$ and the third by $(-7)$ and add: $-31z = -3100$, so $z = 100$; $-7y + 100 = -1580$, so $y = 240$; $x = 470 - 480 + 100 = 90$.
Note: In reality the goods market is very complicated because there are many goods; the equilibrium system has many unknowns and equations and is very hard to solve. Prices also depend on many other factors, not only on supply and demand.`
    ),
  },
  {
    id: 'lt2', page: 20, sectionId: 'muc-4', kind: 'lt', level: 'standard',
    name: T('Luyện tập 2 – Thị trường hải sản', 'Practice 2 – The seafood market'),
    problem: T(
      r`Xét thị trường hải sản gồm ba mặt hàng là cua, tôm và cá. Kí hiệu $x, y, z$ lần lượt là giá $1$ kg cua, $1$ kg tôm và $1$ kg cá (đơn vị nghìn đồng). Kí hiệu $Q_{S_1}, Q_{S_2}$ và $Q_{S_3}$ là lượng cua, tôm và cá mà người bán bằng lòng bán với giá $x, y$ và $z$. Kí hiệu $Q_{D_1}, Q_{D_2}$ và $Q_{D_3}$ tương ứng là lượng cua, tôm và cá mà người mua bằng lòng mua với giá $x, y$ và $z$. Cụ thể các hàm này được cho bởi:
$Q_{S_1} = -300 + x$; $Q_{D_1} = 1300 - 3x + 4y - z$;
$Q_{S_2} = -450 + 3y$; $Q_{D_2} = 1150 + 2x - 5y - z$;
$Q_{S_3} = -400 + 2z$; $Q_{D_3} = 900 - 2x - 3y + 4z$.
Tìm mức giá cua, tôm và cá mà người bán và người mua cùng hài lòng.`,
      r`Consider a seafood market with three goods: crab, shrimp and fish. Let $x, y, z$ be the prices of $1$ kg of crab, $1$ kg of shrimp and $1$ kg of fish (thousand VND). Let $Q_{S_1}, Q_{S_2}$ and $Q_{S_3}$ be the quantities of crab, shrimp and fish sellers are willing to sell at prices $x, y$ and $z$. Let $Q_{D_1}, Q_{D_2}$ and $Q_{D_3}$ be the quantities of crab, shrimp and fish buyers are willing to buy at prices $x, y$ and $z$. The functions are:
$Q_{S_1} = -300 + x$; $Q_{D_1} = 1300 - 3x + 4y - z$;
$Q_{S_2} = -450 + 3y$; $Q_{D_2} = 1150 + 2x - 5y - z$;
$Q_{S_3} = -400 + 2z$; $Q_{D_3} = 900 - 2x - 3y + 4z$.
Find the prices of crab, shrimp and fish at which sellers and buyers are both satisfied.`
    ),
    hint: T(
      r`Cho $Q_{S_i} = Q_{D_i}$ với $i = 1, 2, 3$ rồi thu gọn thành dạng $ax + by + cz = d$.
Cua: $-300 + x = 1300 - 3x + 4y - z$ cho $4x - 4y + z = 1600$.
Làm tương tự cho tôm và cá, rồi giải hệ bằng máy tính cầm tay hoặc Gauss.
Kiểm tra giá dương và lượng cung $Q_{S_i} \ge 0$.`,
      r`Set $Q_{S_i} = Q_{D_i}$ for $i = 1, 2, 3$ and simplify to the form $ax + by + cz = d$.
Crab: $-300 + x = 1300 - 3x + 4y - z$ gives $4x - 4y + z = 1600$.
Do the same for shrimp and fish, then solve by calculator or Gauss.
Check that prices are positive and supply quantities $Q_{S_i} \ge 0$.`
    ),
    solution: T(
      r`Hệ phương trình cân bằng cung – cầu: ${svr(['-300 + x = 1300 - 3x + 4y - z', '-450 + 3y = 1150 + 2x - 5y - z', '-400 + 2z = 900 - 2x - 3y + 4z'])}
Thu gọn: ${sv([[4, -4, 1, 1600], [2, -8, -1, -1600], [2, 3, -2, 1300]])}
Nhân phương trình thứ hai với $(-2)$ rồi cộng phương trình thứ nhất: $12y + 3z = 4800$ hay $4y + z = 1600$. Lấy phương trình thứ ba trừ phương trình thứ hai: $11y - z = 2900$.
Cộng hai phương trình vừa nhận được: $15y = 4500$ nên $y = 300$; $z = 1600 - 4 \cdot 300 = 400$; từ $4x - 4y + z = 1600$: $4x = 1600 + 1200 - 400 = 2400$ nên $x = 600$.
Vậy mức giá để người bán và người mua cùng hài lòng là: cua $600$ nghìn đồng/kg, tôm $300$ nghìn đồng/kg và cá $400$ nghìn đồng/kg.
(Kiểm tra: $Q_{S_1} = 300 = Q_{D_1} = 1300 - 1800 + 1200 - 400$; $Q_{S_2} = 450 = Q_{D_2} = 1150 + 1200 - 1500 - 400$; $Q_{S_3} = 400 = Q_{D_3} = 900 - 1200 - 900 + 1600$.)`,
      r`The supply–demand equilibrium system: ${svr(['-300 + x = 1300 - 3x + 4y - z', '-450 + 3y = 1150 + 2x - 5y - z', '-400 + 2z = 900 - 2x - 3y + 4z'])}
Simplified: ${se([[4, -4, 1, 1600], [2, -8, -1, -1600], [2, 3, -2, 1300]])}
Multiply the second equation by $(-2)$ and add the first: $12y + 3z = 4800$, i.e. $4y + z = 1600$. Subtract the second equation from the third: $11y - z = 2900$.
Add the two new equations: $15y = 4500$, so $y = 300$; $z = 1600 - 4 \cdot 300 = 400$; from $4x - 4y + z = 1600$: $4x = 1600 + 1200 - 400 = 2400$, so $x = 600$.
So the prices at which sellers and buyers are both satisfied are: crab $600$ thousand VND/kg, shrimp $300$ thousand VND/kg and fish $400$ thousand VND/kg.
(Check: $Q_{S_1} = 300 = Q_{D_1} = 1300 - 1800 + 1200 - 400$; $Q_{S_2} = 450 = Q_{D_2} = 1150 + 1200 - 1500 - 400$; $Q_{S_3} = 400 = Q_{D_3} = 900 - 1200 - 900 + 1600$.)`
    ),
  },
  {
    id: 'bt-1-7', page: 20, sectionId: 'bai-tap', kind: 'bt', level: 'standard',
    name: T('Bài tập 1.7', 'Exercise 1.7'),
    problem: T(
      r`Cho hàm cung và hàm cầu của ba mặt hàng như sau:
$Q_{S_1} = -4 + x$; $Q_{D_1} = 70 - x - 2y - 6z$;
$Q_{S_2} = -3 + y$; $Q_{D_2} = 76 - 3x - y - 4z$;
$Q_{S_3} = -6 + 3z$; $Q_{D_3} = 70 - 2x - 3y - 2z$.
Hãy xác định giá cân bằng cung – cầu của ba mặt hàng.`,
      r`Given the supply and demand functions of three goods:
$Q_{S_1} = -4 + x$; $Q_{D_1} = 70 - x - 2y - 6z$;
$Q_{S_2} = -3 + y$; $Q_{D_2} = 76 - 3x - y - 4z$;
$Q_{S_3} = -6 + 3z$; $Q_{D_3} = 70 - 2x - 3y - 2z$.
Determine the supply–demand equilibrium prices of the three goods.`
    ),
    hint: T(
      r`Cho $Q_{S_i} = Q_{D_i}$ với $i = 1, 2, 3$.
Thu gọn từng phương trình về dạng $ax + by + cz = d$ (chuyển ẩn sang vế trái).
Phương trình đầu: $-4 + x = 70 - x - 2y - 6z$ cho $2x + 2y + 6z = 74$, chia $2$ được $x + y + 3z = 37$.
Giải hệ bằng Gauss hoặc máy tính cầm tay.`,
      r`Set $Q_{S_i} = Q_{D_i}$ for $i = 1, 2, 3$.
Simplify each equation to the form $ax + by + cz = d$ (move unknowns to the left).
First equation: $-4 + x = 70 - x - 2y - 6z$ gives $2x + 2y + 6z = 74$; dividing by $2$ gives $x + y + 3z = 37$.
Solve by Gauss or with the calculator.`
    ),
    solution: T(
      r`Hệ cân bằng: $-4 + x = 70 - x - 2y - 6z$; $-3 + y = 76 - 3x - y - 4z$; $-6 + 3z = 70 - 2x - 3y - 2z$.
Thu gọn: ${sv([[1, 1, 3, 37], [3, 2, 4, 79], [2, 3, 5, 76]])}
Nhân phương trình thứ nhất với $(-3)$ rồi cộng phương trình thứ hai; nhân với $(-2)$ rồi cộng phương trình thứ ba: ${sv([[1, 1, 3, 37], [0, -1, -5, -32], [0, 1, -1, 2]])}
Cộng phương trình thứ hai và thứ ba: $-6z = -30$ nên $z = 5$. Khi đó $y - 5 = 2$ nên $y = 7$ và $x = 37 - 7 - 15 = 15$.
Vậy giá cân bằng cung – cầu của ba mặt hàng là $x = 15$, $y = 7$, $z = 5$.
(Kiểm tra: $Q_{S_1} = 11 = Q_{D_1} = 70 - 15 - 14 - 30$; $Q_{S_2} = 4 = Q_{D_2} = 76 - 45 - 7 - 20$; $Q_{S_3} = 9 = Q_{D_3} = 70 - 30 - 21 - 10$.)`,
      r`Equilibrium equations: $-4 + x = 70 - x - 2y - 6z$; $-3 + y = 76 - 3x - y - 4z$; $-6 + 3z = 70 - 2x - 3y - 2z$.
Simplified: ${se([[1, 1, 3, 37], [3, 2, 4, 79], [2, 3, 5, 76]])}
Multiply the first equation by $(-3)$ and add to the second; multiply by $(-2)$ and add to the third: ${se([[1, 1, 3, 37], [0, -1, -5, -32], [0, 1, -1, 2]])}
Add the second and third equations: $-6z = -30$, so $z = 5$. Then $y - 5 = 2$, so $y = 7$ and $x = 37 - 7 - 15 = 15$.
So the equilibrium prices of the three goods are $x = 15$, $y = 7$, $z = 5$.
(Check: $Q_{S_1} = 11 = Q_{D_1} = 70 - 15 - 14 - 30$; $Q_{S_2} = 4 = Q_{D_2} = 76 - 45 - 7 - 20$; $Q_{S_3} = 9 = Q_{D_3} = 70 - 30 - 21 - 10$.)`
    ),
  },
  {
    id: 'bt-1-8', page: 20, sectionId: 'bai-tap', kind: 'bt', level: 'standard',
    name: T('Bài tập 1.8', 'Exercise 1.8'),
    problem: T(
      r`Em Hà so sánh tuổi của mình với chị Mai và anh Nam. Tuổi của anh Nam gấp ba lần tuổi của em Hà. Cách đây bảy năm tuổi của chị Mai bằng nửa số tuổi của anh Nam. Ba năm nữa tuổi của anh Nam bằng tổng số tuổi của chị Mai và em Hà. Hỏi tuổi của mỗi người là bao nhiêu?`,
      r`Ha compares her age with Mai’s and Nam’s. Nam’s age is three times Ha’s age. Seven years ago Mai’s age was half of Nam’s age. In three years Nam’s age will equal the sum of Mai’s and Ha’s ages. How old is each person?`
    ),
    hint: T(
      r`Gọi $x, y, z$ là tuổi hiện nay của Hà, Mai, Nam.
“Nam gấp ba Hà”: $z = 3x$.
“Cách đây bảy năm Mai bằng nửa Nam”: $y - 7 = \dfrac{z - 7}{2}$, nhân hai vế với $2$.
“Ba năm nữa Nam bằng tổng Mai và Hà”: $z + 3 = (y + 3) + (x + 3)$.`,
      r`Let $x, y, z$ be the current ages of Ha, Mai, Nam.
“Nam is three times Ha”: $z = 3x$.
“Seven years ago Mai was half of Nam”: $y - 7 = \dfrac{z - 7}{2}$; multiply both sides by $2$.
“In three years Nam equals Mai plus Ha”: $z + 3 = (y + 3) + (x + 3)$.`
    ),
    solution: T(
      r`Gọi $x, y, z$ (tuổi) lần lượt là tuổi hiện nay của Hà, Mai và Nam.
Nam gấp ba lần Hà: $z = 3x$ hay $-3x + z = 0$. Cách đây bảy năm: $y - 7 = \dfrac{z - 7}{2}$ hay $2y - z = 7$. Ba năm nữa: $z + 3 = (y + 3) + (x + 3)$ hay $x + y - z = -3$.
Ta có hệ: ${sv([[-3, 0, 1, 0], [0, 2, -1, 7], [1, 1, -1, -3]])}
Đổi chỗ phương trình thứ nhất và thứ ba, rồi khử $x$: ${sv([[1, 1, -1, -3], [0, 3, -2, -9], [0, 2, -1, 7]])}
Nhân phương trình thứ ba với $3$, phương trình thứ hai với $(-2)$ rồi cộng: $z = 39$. Từ $2y - 39 = 7$ có $y = 23$; từ $x + 23 - 39 = -3$ có $x = 13$.
Vậy Hà $13$ tuổi, Mai $23$ tuổi và Nam $39$ tuổi.
(Kiểm tra: $39 = 3 \cdot 13$; bảy năm trước Mai $16$, Nam $32$; ba năm nữa Nam $42 = 26 + 16$.)`,
      r`Let $x, y, z$ (years) be the current ages of Ha, Mai and Nam.
Nam is three times Ha: $z = 3x$, i.e. $-3x + z = 0$. Seven years ago: $y - 7 = \dfrac{z - 7}{2}$, i.e. $2y - z = 7$. In three years: $z + 3 = (y + 3) + (x + 3)$, i.e. $x + y - z = -3$.
We get the system: ${se([[-3, 0, 1, 0], [0, 2, -1, 7], [1, 1, -1, -3]])}
Swap the first and third equations, then eliminate $x$: ${se([[1, 1, -1, -3], [0, 3, -2, -9], [0, 2, -1, 7]])}
Multiply the third equation by $3$ and the second by $(-2)$ and add: $z = 39$. From $2y - 39 = 7$, $y = 23$; from $x + 23 - 39 = -3$, $x = 13$.
So Ha is $13$, Mai is $23$ and Nam is $39$.
(Check: $39 = 3 \cdot 13$; seven years ago Mai was $16$ and Nam $32$; in three years Nam will be $42 = 26 + 16$.)`
    ),
  },
  {
    id: 'bt-1-9', page: 20, sectionId: 'bai-tap', kind: 'bt', level: 'advanced',
    name: T('Bài tập 1.9', 'Exercise 1.9'),
    problem: T(
      r`Bác Việt có $330\,740$ nghìn đồng, bác chia số tiền này thành ba phần và đem đầu tư vào ba hình thức: Phần thứ nhất bác đầu tư vào chứng khoán với lãi thu được $4\%$ một năm; phần thứ hai bác mua vàng thu lãi $5\%$ một năm và phần thứ ba bác gửi tiết kiệm với lãi suất $6\%$ một năm. Sau một năm, kể cả gốc và lãi bác thu được ba món tiền bằng nhau. Hỏi tổng số tiền cả gốc và lãi bác thu được sau một năm là bao nhiêu?`,
      r`Mr. Viet has $330{,}740$ thousand VND. He splits this money into three parts and invests in three ways: the first part in stocks earning $4\%$ per year; the second part in gold earning $5\%$ per year; the third part in a savings account at $6\%$ per year. After one year, counting principal and interest, he gets three equal amounts. What is the total amount (principal and interest) he collects after one year?`
    ),
    hint: T(
      r`Gọi $x, y, z$ (nghìn đồng) là ba phần tiền đầu tư. Tổng: $x + y + z = 330\,740$.
Sau một năm (gốc + lãi): $1{,}04x$, $1{,}05y$, $1{,}06z$.
Ba món tiền bằng nhau: $1{,}04x = 1{,}05y$ và $1{,}05y = 1{,}06z$.
Tổng số tiền sau một năm là $3$ lần một món tiền (ví dụ $3 \cdot 1{,}04x$).`,
      r`Let $x, y, z$ (thousand VND) be the three invested parts. Total: $x + y + z = 330{,}740$.
After one year (principal + interest): $1.04x$, $1.05y$, $1.06z$.
The three amounts are equal: $1.04x = 1.05y$ and $1.05y = 1.06z$.
The total after one year is $3$ times one amount (for example $3 \cdot 1.04x$).`
    ),
    solution: T(
      r`Gọi $x, y, z$ (nghìn đồng) là số tiền bác đầu tư vào chứng khoán, vàng và tiết kiệm. Ta có hệ: ${sv([[1, 1, 1, 330740], ['1,04', '-1,05', 0, 0], [0, '1,05', '-1,06', 0]])}
Giải hệ (bằng Gauss hoặc máy tính cầm tay) được $x = 111\,300$, $y = 110\,240$, $z = 109\,200$.
Mỗi món tiền sau một năm là $1{,}04 \cdot 111\,300 = 115\,752$ (nghìn đồng); kiểm tra $1{,}05 \cdot 110\,240 = 115\,752$ và $1{,}06 \cdot 109\,200 = 115\,752$.
Vậy tổng số tiền cả gốc và lãi bác thu được sau một năm là $3 \cdot 115\,752 = 347\,256$ nghìn đồng.`,
      r`Let $x, y, z$ (thousand VND) be the amounts invested in stocks, gold and savings. We get the system: ${se([[1, 1, 1, 330740], ['1,04', '-1,05', 0, 0], [0, '1,05', '-1,06', 0]])}
Solving (by Gauss or calculator) gives $x = 111{,}300$, $y = 110{,}240$, $z = 109{,}200$.
Each amount after one year is $1.04 \cdot 111{,}300 = 115{,}752$ (thousand VND); check $1.05 \cdot 110{,}240 = 115{,}752$ and $1.06 \cdot 109{,}200 = 115{,}752$.
So the total principal and interest he collects after one year is $3 \cdot 115{,}752 = 347{,}256$ thousand VND.`
    ),
  },
  {
    id: 'bt-1-10', page: 20, sectionId: 'bai-tap', kind: 'bt', level: 'standard',
    name: T('Bài tập 1.10', 'Exercise 1.10'),
    problem: T(
      r`Một tuyến cáp treo có ba loại vé sau đây: vé đi lên giá $250$ nghìn đồng; vé đi xuống giá $200$ nghìn đồng và vé hai chiều giá $400$ nghìn đồng. Một ngày nhà ga cáp treo thu được tổng số tiền là $251$ triệu đồng. Tìm số vé bán ra mỗi loại, biết rằng nhân viên quản lí cáp treo đếm được $680$ lượt người đi lên và $520$ lượt người đi xuống.`,
      r`A cable car line has three ticket types: an uphill ticket costs $250$ thousand VND; a downhill ticket costs $200$ thousand VND and a round-trip ticket costs $400$ thousand VND. One day the station collects a total of $251$ million VND. Find the number of tickets sold of each type, knowing that the manager counted $680$ uphill rides and $520$ downhill rides.`
    ),
    hint: T(
      r`Gọi $x, y, z$ là số vé lên, vé xuống, vé hai chiều.
Vé hai chiều được tính cả một lượt lên và một lượt xuống: lượt lên $= x + z = 680$, lượt xuống $= y + z = 520$.
Doanh thu (nghìn đồng): $250x + 200y + 400z = 251\,000$ ($251$ triệu đồng $= 251\,000$ nghìn đồng).`,
      r`Let $x, y, z$ be the numbers of uphill, downhill and round-trip tickets.
A round-trip ticket counts as one uphill and one downhill ride: uphill rides $= x + z = 680$, downhill rides $= y + z = 520$.
Revenue (thousand VND): $250x + 200y + 400z = 251{,}000$ ($251$ million VND $= 251{,}000$ thousand VND).`
    ),
    solution: T(
      r`Gọi $x, y, z$ lần lượt là số vé đi lên, vé đi xuống và vé hai chiều bán ra. Ta có hệ: ${sv([[1, 0, 1, 680], [0, 1, 1, 520], [250, 200, 400, 251000]])}
Nhân phương trình thứ nhất với $(-250)$ rồi cộng phương trình thứ ba: ${sv([[1, 0, 1, 680], [0, 1, 1, 520], [0, 200, 150, 81000]])}
Nhân phương trình thứ hai với $(-200)$ rồi cộng phương trình thứ ba: $-50z = -23000$ nên $z = 460$. Khi đó $y = 520 - 460 = 60$ và $x = 680 - 460 = 220$.
Vậy bán ra $220$ vé đi lên, $60$ vé đi xuống và $460$ vé hai chiều.
(Kiểm tra: $250 \cdot 220 + 200 \cdot 60 + 400 \cdot 460 = 55\,000 + 12\,000 + 184\,000 = 251\,000$.)`,
      r`Let $x, y, z$ be the numbers of uphill, downhill and round-trip tickets sold. We get the system: ${se([[1, 0, 1, 680], [0, 1, 1, 520], [250, 200, 400, 251000]])}
Multiply the first equation by $(-250)$ and add to the third: ${se([[1, 0, 1, 680], [0, 1, 1, 520], [0, 200, 150, 81000]])}
Multiply the second equation by $(-200)$ and add to the third: $-50z = -23000$, so $z = 460$. Then $y = 520 - 460 = 60$ and $x = 680 - 460 = 220$.
So $220$ uphill tickets, $60$ downhill tickets and $460$ round-trip tickets were sold.
(Check: $250 \cdot 220 + 200 \cdot 60 + 400 \cdot 460 = 55{,}000 + 12{,}000 + 184{,}000 = 251{,}000$.)`
    ),
  },
  {
    id: 'bt-1-11', page: 20, sectionId: 'bai-tap', kind: 'bt', level: 'standard',
    name: T('Bài tập 1.11', 'Exercise 1.11'),
    problem: T(
      r`Ba lớp $10A$, $10B$, $10C$ của một trường trung học phổ thông gồm $128$ em học sinh cùng tham gia lao động trồng cây. Tính trung bình, mỗi em lớp $10A$ trồng được $3$ cây xoan và $4$ cây bạch đàn; mỗi em lớp $10B$ trồng được $2$ cây xoan và $5$ cây bạch đàn; mỗi em lớp $10C$ trồng được $6$ cây xoan. Cả ba lớp trồng được tổng cộng $476$ cây xoan và $375$ cây bạch đàn. Hỏi mỗi lớp có bao nhiêu em?`,
      r`Three classes $10A$, $10B$, $10C$ of a high school with $128$ students in total take part in a tree-planting activity. On average, each student of $10A$ plants $3$ neem trees and $4$ eucalyptus trees; each student of $10B$ plants $2$ neem trees and $5$ eucalyptus trees; each student of $10C$ plants $6$ neem trees. The three classes plant a total of $476$ neem trees and $375$ eucalyptus trees. How many students does each class have?`
    ),
    hint: T(
      r`Gọi $x, y, z$ là số học sinh lớp $10A$, $10B$, $10C$: $x + y + z = 128$.
Số cây xoan: $3x + 2y + 6z = 476$.
Số cây bạch đàn (lớp $10C$ không trồng): $4x + 5y = 375$.
Giải bằng Gauss hoặc máy tính cầm tay.`,
      r`Let $x, y, z$ be the numbers of students in $10A$, $10B$, $10C$: $x + y + z = 128$.
Neem trees: $3x + 2y + 6z = 476$.
Eucalyptus trees (class $10C$ plants none): $4x + 5y = 375$.
Solve by Gauss or with the calculator.`
    ),
    solution: T(
      r`Gọi $x, y, z$ lần lượt là số học sinh các lớp $10A$, $10B$, $10C$. Ta có hệ: ${sv([[1, 1, 1, 128], [3, 2, 6, 476], [4, 5, 0, 375]])}
Nhân phương trình thứ nhất với $(-3)$ rồi cộng phương trình thứ hai; nhân với $(-4)$ rồi cộng phương trình thứ ba: ${sv([[1, 1, 1, 128], [0, -1, 3, 92], [0, 1, -4, -137]])}
Cộng phương trình thứ hai và thứ ba: $-z = -45$ nên $z = 45$. Từ $-y + 135 = 92$ có $y = 43$; $x = 128 - 43 - 45 = 40$.
Vậy lớp $10A$ có $40$ em, lớp $10B$ có $43$ em, lớp $10C$ có $45$ em.
(Kiểm tra: $3 \cdot 40 + 2 \cdot 43 + 6 \cdot 45 = 476$; $4 \cdot 40 + 5 \cdot 43 = 375$.)`,
      r`Let $x, y, z$ be the numbers of students in classes $10A$, $10B$, $10C$. We get the system: ${se([[1, 1, 1, 128], [3, 2, 6, 476], [4, 5, 0, 375]])}
Multiply the first equation by $(-3)$ and add to the second; multiply by $(-4)$ and add to the third: ${se([[1, 1, 1, 128], [0, -1, 3, 92], [0, 1, -4, -137]])}
Add the second and third equations: $-z = -45$, so $z = 45$. From $-y + 135 = 92$, $y = 43$; $x = 128 - 43 - 45 = 40$.
So class $10A$ has $40$ students, $10B$ has $43$ and $10C$ has $45$.
(Check: $3 \cdot 40 + 2 \cdot 43 + 6 \cdot 45 = 476$; $4 \cdot 40 + 5 \cdot 43 = 375$.)`
    ),
  },
  {
    id: 'bt-1-12', page: 20, sectionId: 'bai-tap', kind: 'bt', level: 'basic',
    name: T('Bài tập 1.12', 'Exercise 1.12'),
    problem: T(
      r`Cân bằng phương trình phản ứng hoá học đốt cháy methane trong oxygen: $\mathrm{CH_4 + O_2 \to CO_2 + H_2O}$.`,
      r`Balance the chemical reaction equation for burning methane in oxygen: $\mathrm{CH_4 + O_2 \to CO_2 + H_2O}$.`
    ),
    hint: T(
      r`Đặt $x\,\mathrm{CH_4} + y\,\mathrm{O_2} \to z\,\mathrm{CO_2} + t\,\mathrm{H_2O}$.
Carbon: $x = z$. Hydrogen: $4x = 2t$. Oxygen: $2y = 2z + t$.
Chọn $x = 1$ rồi tìm $z, t, y$.`,
      r`Write $x\,\mathrm{CH_4} + y\,\mathrm{O_2} \to z\,\mathrm{CO_2} + t\,\mathrm{H_2O}$.
Carbon: $x = z$. Hydrogen: $4x = 2t$. Oxygen: $2y = 2z + t$.
Choose $x = 1$ and find $z, t, y$.`
    ),
    solution: T(
      r`Giả sử $x, y, z, t$ là các số nguyên dương thoả mãn $x\,\mathrm{CH_4} + y\,\mathrm{O_2} \to z\,\mathrm{CO_2} + t\,\mathrm{H_2O}$.
Ta có hệ: ${svr(['x = z', '4x = 2t', '2y = 2z + t'])}
Suy ra $z = x$, $t = 2x$ và $2y = 2x + 2x = 4x$ nên $y = 2x$.
Chọn $x = 1$: $y = 2$, $z = 1$, $t = 2$.
Phương trình cân bằng: $\mathrm{CH_4 + 2O_2 \to CO_2 + 2H_2O}$.`,
      r`Suppose $x, y, z, t$ are positive integers satisfying $x\,\mathrm{CH_4} + y\,\mathrm{O_2} \to z\,\mathrm{CO_2} + t\,\mathrm{H_2O}$.
We get the system: ${svr(['x = z', '4x = 2t', '2y = 2z + t'])}
So $z = x$, $t = 2x$ and $2y = 2x + 2x = 4x$, hence $y = 2x$.
Choose $x = 1$: $y = 2$, $z = 1$, $t = 2$.
Balanced equation: $\mathrm{CH_4 + 2O_2 \to CO_2 + 2H_2O}$.`
    ),
  },
  {
    id: 'bt-1-13', page: 20, pageEnd: 21, sectionId: 'bai-tap', kind: 'bt', level: 'standard',
    name: T('Bài tập 1.13', 'Exercise 1.13'),
    problem: T(
      r`Cho đoạn mạch như Hình 1.2. Gọi $I$ là cường độ dòng điện của mạch chính, $I_1$, $I_2$ và $I_3$ là cường độ dòng điện mạch rẽ. Cho biết $R_1 = 6\ \Omega$, $R_2 = 8\ \Omega$, $I = 3\ \text{A}$ và $I_3 = 2\ \text{A}$. Tính điện trở $R_3$ và hiệu điện thế $U$ giữa hai đầu đoạn mạch.`,
      r`Consider the circuit of Figure 1.2. Let $I$ be the current in the main circuit, and $I_1$, $I_2$, $I_3$ the currents in the branches. Given $R_1 = 6\ \Omega$, $R_2 = 8\ \Omega$, $I = 3\ \text{A}$ and $I_3 = 2\ \text{A}$. Find the resistance $R_3$ and the voltage $U$ across the circuit.`
    ),
    hint: T(
      r`Hình 1.2: nhánh trên gồm $R_1$ nối tiếp $R_2$ (cùng một dòng điện, $I_1 = I_2$); nhánh dưới là $R_3$ với dòng $I_3$.
Dòng mạch chính bằng tổng dòng hai nhánh: $I = I_1 + I_3$, suy ra $I_1$.
Hiệu điện thế trên nhánh trên: $U = (R_1 + R_2)I_1$; trên nhánh dưới: $U = R_3I_3$.
Gọi $x = I_1$, $y = U$, $z = R_3$ để lập hệ ba ẩn.`,
      r`Figure 1.2: the upper branch has $R_1$ in series with $R_2$ (same current, $I_1 = I_2$); the lower branch is $R_3$ with current $I_3$.
The main current equals the sum of the branch currents: $I = I_1 + I_3$, which gives $I_1$.
Voltage across the upper branch: $U = (R_1 + R_2)I_1$; across the lower branch: $U = R_3I_3$.
Let $x = I_1$, $y = U$, $z = R_3$ to set up a system in three unknowns.`
    ),
    solution: T(
      r`Nhánh trên gồm $R_1$ nối tiếp $R_2$ nên $I_2 = I_1$. Gọi $x = I_1$ (A), $y = U$ (V), $z = R_3$ ($\Omega$).
Dòng mạch chính: $I_1 + I_3 = I$ nên $x + 2 = 3$ hay $x = 1$. Hiệu điện thế nhánh trên: $y = (6 + 8)x$ hay $-14x + y = 0$. Hiệu điện thế nhánh dưới: $y = z \cdot 2$ hay $y - 2z = 0$.
Hệ phương trình: ${sv([[1, 0, 0, 1], [-14, 1, 0, 0], [0, 1, -2, 0]])}
Từ phương trình thứ nhất $x = 1$; phương trình thứ hai cho $y = 14$; phương trình thứ ba cho $z = 7$.
Vậy $I_1 = I_2 = 1\ \text{A}$, hiệu điện thế $U = 14\ \text{V}$ và điện trở $R_3 = 7\ \Omega$.`,
      r`The upper branch has $R_1$ in series with $R_2$, so $I_2 = I_1$. Let $x = I_1$ (A), $y = U$ (V), $z = R_3$ ($\Omega$).
Main current: $I_1 + I_3 = I$, so $x + 2 = 3$, i.e. $x = 1$. Voltage across the upper branch: $y = (6 + 8)x$, i.e. $-14x + y = 0$. Voltage across the lower branch: $y = z \cdot 2$, i.e. $y - 2z = 0$.
System: ${se([[1, 0, 0, 1], [-14, 1, 0, 0], [0, 1, -2, 0]])}
The first equation gives $x = 1$; the second gives $y = 14$; the third gives $z = 7$.
So $I_1 = I_2 = 1\ \text{A}$, the voltage is $U = 14\ \text{V}$ and the resistance is $R_3 = 7\ \Omega$.`
    ),
    teacherNote: 'Hình 1.2 (trang 21): nhánh trên có R1 và R2 nối tiếp (I1 ở đầu nhánh, I2 giữa R1 và R2), nhánh dưới có R3 với dòng I3; mạch chính có dòng I và nguồn U. Nếu hình của bạn khác (R1, R2, R3 mắc khác), hãy cho tôi biết để sửa lại lời giải.',
  },
  {
    id: 'bt-1-14', page: 21, sectionId: 'bai-tap', kind: 'bt', level: 'advanced',
    name: T('Bài tập 1.14', 'Exercise 1.14'),
    problem: T(
      r`Mỗi giai đoạn phát triển của thực vật cần phân bón với tỉ lệ N, P, K nhất định. Bác An làm vườn muốn bón phân cho một cây cảnh có tỉ lệ N : P : K cân bằng nhau. Bác An có ba bao phân bón:
Bao 1 có tỉ lệ N : P : K là $12 : 7 : 12$.
Bao 2 có tỉ lệ N : P : K là $6 : 30 : 25$.
Bao 3 có tỉ lệ N : P : K là $30 : 16 : 11$.
Hỏi phải trộn ba loại phân bón trên với tỉ lệ bao nhiêu để có hỗn hợp phân bón với tỉ lệ N : P : K là $15 : 15 : 15$?
Chú ý rằng trên mỗi bao phân người ta thường viết một tỉ lệ N : P : K nhất định. Chẳng hạn trên bao phân $1$ ghi tỉ lệ N : P : K là $12 : 7 : 12$ nghĩa là hàm lượng đạm N (nitơ) chiếm $12\%$, lân P (tức là $\mathrm{P_2O_5}$) chiếm $7\%$ và kali K (tức là $\mathrm{K_2O}$) chiếm $12\%$, còn các loại khác chiếm $100\% - (12\% + 7\% + 12\%) = 69\%$.`,
      r`Each growth stage of a plant needs fertilizer with a certain N, P, K ratio. Gardener An wants to fertilize an ornamental plant with a balanced N : P : K ratio. He has three bags of fertilizer:
Bag 1 has N : P : K ratio $12 : 7 : 12$.
Bag 2 has N : P : K ratio $6 : 30 : 25$.
Bag 3 has N : P : K ratio $30 : 16 : 11$.
In what proportion must the three fertilizers be mixed to get a mixture with N : P : K ratio $15 : 15 : 15$?
Note that each fertilizer bag usually shows a certain N : P : K ratio. For example, the ratio $12 : 7 : 12$ on bag $1$ means nitrogen N makes up $12\%$, phosphorus P (i.e. $\mathrm{P_2O_5}$) makes up $7\%$ and potassium K (i.e. $\mathrm{K_2O}$) makes up $12\%$, while other components make up $100\% - (12\% + 7\% + 12\%) = 69\%$.`
    ),
    hint: T(
      r`Gọi $x, y, z$ là phần khối lượng của bao $1$, $2$, $3$ trong hỗn hợp: $x + y + z = 1$.
Hàm lượng N trong hỗn hợp: $12x + 6y + 30z$ (đơn vị %). Làm tương tự cho P và K.
Cần $15 : 15 : 15$ nên N $= 15$ và P $= 15$ (khi đó K cũng bằng $15$).
Lập ba phương trình rồi giải; tỉ lệ trộn là $x : y : z$.`,
      r`Let $x, y, z$ be the mass fractions of bags $1$, $2$, $3$ in the mixture: $x + y + z = 1$.
The N content of the mixture is $12x + 6y + 30z$ (in %). Do the same for P and K.
We need $15 : 15 : 15$, so N $= 15$ and P $= 15$ (then K is also $15$).
Set up three equations and solve; the mixing ratio is $x : y : z$.`
    ),
    solution: T(
      r`Gọi $x, y, z$ lần lượt là phần khối lượng của bao $1$, bao $2$, bao $3$ trong hỗn hợp, tức $x + y + z = 1$.
Hàm lượng N: $12x + 6y + 30z = 15$. Hàm lượng P: $7x + 30y + 16z = 15$. (Hàm lượng K: $12x + 25y + 11z = 15$ sẽ được kiểm tra sau.)
Ta có hệ: ${sv([[1, 1, 1, 1], [12, 6, 30, 15], [7, 30, 16, 15]])}
Nhân phương trình thứ nhất với $(-12)$ rồi cộng phương trình thứ hai; nhân với $(-7)$ rồi cộng phương trình thứ ba: ${sv([[1, 1, 1, 1], [0, -6, 18, 3], [0, 23, 9, 8]])}
Nhân phương trình thứ hai với $23$, phương trình thứ ba với $6$ rồi cộng: $(414 + 54)z = 69 + 48$ nên $z = \dfrac{117}{468} = \dfrac{1}{4}$. Từ $-6y + 18z = 3$: $y = \dfrac{1}{4}$. Từ $x + y + z = 1$: $x = \dfrac{1}{2}$.
Kiểm tra K: $12 \cdot \dfrac{1}{2} + 25 \cdot \dfrac{1}{4} + 11 \cdot \dfrac{1}{4} = 6 + 6{,}25 + 2{,}75 = 15$.
Vậy phải trộn bao $1$, bao $2$, bao $3$ với tỉ lệ $x : y : z = \dfrac{1}{2} : \dfrac{1}{4} : \dfrac{1}{4} = 2 : 1 : 1$.`,
      r`Let $x, y, z$ be the mass fractions of bags $1$, $2$, $3$ in the mixture, i.e. $x + y + z = 1$.
N content: $12x + 6y + 30z = 15$. P content: $7x + 30y + 16z = 15$. (The K content $12x + 25y + 11z = 15$ will be checked afterwards.)
We get the system: ${se([[1, 1, 1, 1], [12, 6, 30, 15], [7, 30, 16, 15]])}
Multiply the first equation by $(-12)$ and add to the second; multiply by $(-7)$ and add to the third: ${se([[1, 1, 1, 1], [0, -6, 18, 3], [0, 23, 9, 8]])}
Multiply the second equation by $23$ and the third by $6$ and add: $(414 + 54)z = 69 + 48$, so $z = \dfrac{117}{468} = \dfrac{1}{4}$. From $-6y + 18z = 3$: $y = \dfrac{1}{4}$. From $x + y + z = 1$: $x = \dfrac{1}{2}$.
Check K: $12 \cdot \dfrac{1}{2} + 25 \cdot \dfrac{1}{4} + 11 \cdot \dfrac{1}{4} = 6 + 6.25 + 2.75 = 15$.
So bags $1$, $2$, $3$ must be mixed in the ratio $x : y : z = \dfrac{1}{2} : \dfrac{1}{4} : \dfrac{1}{4} = 2 : 1 : 1$.`
    ),
  },
  {
    id: 'doc-leontief', page: 21, pageEnd: 22, sectionId: 'muc-5', kind: 'doc', level: 'advanced',
    name: T('Em có biết? – Mô hình kinh tế Leontief', 'Did you know? – The Leontief economic model'),
    problem: T(
      r`Wassily Leontief (1906 – 1999) là nhà kinh tế học người Mỹ, gốc Nga. Ông đã đóng góp một số lí thuyết sâu sắc cho kinh tế học, trong đó mô hình kinh tế Leontief đưa ông đến với giải thưởng Nobel năm 1973. Mô hình kinh tế Leontief biểu thị sự phụ thuộc giữa các ngành sản xuất trong một nền kinh tế bởi một hệ phương trình bậc nhất: Xét một nền kinh tế gồm $n$ ngành sản xuất hàng hoá $N_1, N_2, \dots, N_n$. Để sản xuất, mỗi ngành cần tiêu thụ hàng hoá của bản thân ngành mình và các ngành khác của nền kinh tế đó. Giả sử để sản xuất ra một đơn vị hàng hoá, ngành $N_j$ cần tiêu thụ $a_{ij}$ đơn vị hàng hoá của ngành $N_i$ ($i, j \in \{1, 2, \dots, n\}$). Vấn đề đặt ra là tính số đơn vị hàng hoá mà mỗi ngành trên cần sản xuất để sau tiêu thụ do sản xuất, ngành $N_i$ ($i \in \{1, \dots, n\}$) có thể xuất ra ngoài nền kinh tế nói trên $b_i$ đơn vị hàng hoá.`,
      r`Wassily Leontief (1906 – 1999) was an American economist of Russian origin. He made several deep contributions to economics, among them the Leontief economic model, which earned him the 1973 Nobel Prize. The Leontief model expresses the dependence among production industries in an economy by a linear system: consider an economy with $n$ industries $N_1, N_2, \dots, N_n$ producing goods. To produce, each industry needs to consume goods of its own industry and of the other industries of that economy. Suppose that to produce one unit of goods, industry $N_j$ needs to consume $a_{ij}$ units of goods of industry $N_i$ ($i, j \in \{1, 2, \dots, n\}$). The problem is to compute the number of units of goods each industry must produce so that, after the consumption caused by production, industry $N_i$ ($i \in \{1, \dots, n\}$) can supply $b_i$ units of goods outside the economy.`
    ),
    hint: T(
      r`Gọi $x_j$ là số đơn vị hàng hoá ngành $N_j$ cần sản xuất.
Để sản xuất $x_j$ đơn vị, ngành $N_j$ tiêu thụ $a_{ij}x_j$ đơn vị hàng hoá của ngành $N_i$.
Tổng lượng ngành $N_i$ bị tiêu thụ do sản xuất là $a_{i1}x_1 + \cdots + a_{in}x_n$.
Lượng còn lại của ngành $N_i$ là $x_i$ trừ đi tổng đó, và phải bằng $b_i$.
Với $n = 3$ ta có ba phương trình bậc nhất, ba ẩn $x_1, x_2, x_3$.`,
      r`Let $x_j$ be the number of units of goods industry $N_j$ must produce.
To produce $x_j$ units, industry $N_j$ consumes $a_{ij}x_j$ units of goods of industry $N_i$.
The total amount of industry $N_i$’s goods consumed by production is $a_{i1}x_1 + \cdots + a_{in}x_n$.
What is left of industry $N_i$ is $x_i$ minus that total, and it must equal $b_i$.
For $n = 3$ we get three linear equations in the three unknowns $x_1, x_2, x_3$.`
    ),
    solution: T(
      r`Gọi $x_1, \dots, x_n$ tương ứng là số đơn vị hàng hoá mà các ngành $N_1, \dots, N_n$ cần sản xuất. Để sản xuất $x_j$ đơn vị hàng hoá, ngành $N_j$ cần tiêu thụ $a_{ij}x_j$ đơn vị hàng hoá của ngành $N_i$.
Do đó, sau tiêu thụ do sản xuất, số đơn vị hàng hoá ngành $N_i$ còn lại là $x_i - a_{i1}x_1 - \cdots - a_{in}x_n$.
Sau tiêu thụ do sản xuất, ngành $N_i$ còn $b_i$ đơn vị hàng hoá nên ta có hệ phương trình (với $n$ ẩn là $x_1, \dots, x_n$): ${svr(['x_1 - a_{11}x_1 - a_{12}x_2 - \\cdots - a_{1n}x_n = b_1', '\\cdots\\cdots\\cdots\\cdots\\cdots\\cdots\\cdots\\cdots', 'x_n - a_{n1}x_1 - a_{n2}x_2 - \\cdots - a_{nn}x_n = b_n'])}
hay là $(1 - a_{11})x_1 - a_{12}x_2 - \cdots - a_{1n}x_n = b_1$, ..., $-a_{n1}x_1 - a_{n2}x_2 - \cdots + (1 - a_{nn})x_n = b_n$.
Trong trường hợp $n = 3$, hệ trên sẽ trở thành hệ phương trình bậc nhất ba ẩn.
Trong Bài 1, em đã được học phương pháp Gauss để giải hệ ba phương trình bậc nhất ba ẩn. Phương pháp Gauss còn được áp dụng cho hệ phương trình bậc nhất $n$ ẩn, do đó hệ phương trình gắn với mô hình kinh tế Leontief là hoàn toàn có thể giải quyết được.
(Theo sách Wassily Leontief (1986), Input-output Economics, Oxford University Press.)`,
      r`Let $x_1, \dots, x_n$ be the numbers of units of goods that industries $N_1, \dots, N_n$ must produce. To produce $x_j$ units, industry $N_j$ consumes $a_{ij}x_j$ units of goods of industry $N_i$.
Therefore, after the consumption caused by production, the number of units left in industry $N_i$ is $x_i - a_{i1}x_1 - \cdots - a_{in}x_n$.
After that consumption, industry $N_i$ has $b_i$ units left, so we have the system (with $n$ unknowns $x_1, \dots, x_n$): ${svr(['x_1 - a_{11}x_1 - a_{12}x_2 - \\cdots - a_{1n}x_n = b_1', '\\cdots\\cdots\\cdots\\cdots\\cdots\\cdots\\cdots\\cdots', 'x_n - a_{n1}x_1 - a_{n2}x_2 - \\cdots - a_{nn}x_n = b_n'])}
that is $(1 - a_{11})x_1 - a_{12}x_2 - \cdots - a_{1n}x_n = b_1$, ..., $-a_{n1}x_1 - a_{n2}x_2 - \cdots + (1 - a_{nn})x_n = b_n$.
When $n = 3$, the system becomes a linear system in three unknowns.
In Lesson 1 you learned Gaussian elimination for systems of three linear equations in three unknowns. Gaussian elimination also applies to linear systems with $n$ unknowns, so the system attached to the Leontief model can be solved completely.
(From Wassily Leontief (1986), Input-output Economics, Oxford University Press.)`
    ),
    teacherNote: 'Mục đọc thêm, không có bài tập tính toán. Có thể cho học sinh tự đặt số liệu a_ij, b_i cho n = 3 rồi giải bằng máy tính cầm tay (canvas Leontief ở Tab 1 mục 5).',
  },
];

// ---------------------------------------------------------------------
// 6. LUYỆN TẬP (Tab 4) – 3 phần theo cấu trúc đề mới
//    'nb' = Nhận biết · 'th' = Thông hiểu · 'vd' = Vận dụng
// ---------------------------------------------------------------------
export type Lv = 'nb' | 'th' | 'vd';

export const QUIZ = {
  // PHẦN I – Trắc nghiệm nhiều lựa chọn (6 câu: 3 nhận biết + 3 thông hiểu). correctIndex: 0=A, 1=B, 2=C, 3=D
  multipleChoice: [
    {
      id: 'mcq-1', lv: 'nb' as Lv,
      question: T(r`Bước đầu tiên khi giải bài toán bằng cách lập hệ phương trình là:`, r`The first step when solving a problem by setting up a system of equations is:`),
      options: [
        T(r`Giải hệ phương trình`, r`Solve the system of equations`),
        T(r`Chọn ẩn, đặt điều kiện cho ẩn và lập các phương trình`, r`Choose the unknowns, state their conditions and write the equations`),
        T(r`Kiểm tra nghiệm và kết luận`, r`Check the solution and conclude`),
        T(r`Dùng máy tính cầm tay tìm đáp số`, r`Use a calculator to find the answer`),
      ],
      correctIndex: 1,
      explanation: T(
        r`Ba bước: (1) lập hệ (chọn ẩn, đặt điều kiện, lập phương trình); (2) giải hệ; (3) kiểm tra nghiệm thích hợp và kết luận.`,
        r`Three steps: (1) set up the system (choose unknowns, conditions, equations); (2) solve it; (3) check which solution fits and conclude.`
      ),
    },
    {
      id: 'mcq-2', lv: 'nb' as Lv,
      question: T(r`Hệ phương trình cân bằng cung – cầu của ba mặt hàng gồm các phương trình nào?`, r`Which equations form the supply–demand equilibrium system of three goods?`),
      options: [
        T(r`$Q_{S_i} = Q_{D_i}$ với $i = 1, 2, 3$`, r`$Q_{S_i} = Q_{D_i}$ for $i = 1, 2, 3$`),
        T(r`$Q_{S_1} + Q_{S_2} + Q_{S_3} = 0$`, r`$Q_{S_1} + Q_{S_2} + Q_{S_3} = 0$`),
        T(r`$Q_{D_i} = x + y + z$ với $i = 1, 2, 3$`, r`$Q_{D_i} = x + y + z$ for $i = 1, 2, 3$`),
        T(r`$Q_{S_i} > Q_{D_i}$ với $i = 1, 2, 3$`, r`$Q_{S_i} > Q_{D_i}$ for $i = 1, 2, 3$`),
      ],
      correctIndex: 0,
      explanation: T(
        r`Người bán và người mua cùng hài lòng khi lượng cung bằng lượng cầu ở mỗi mặt hàng: $Q_{S_i} = Q_{D_i}$.`,
        r`Sellers and buyers are both satisfied when supply equals demand for each good: $Q_{S_i} = Q_{D_i}$.`
      ),
    },
    {
      id: 'mcq-3', lv: 'nb' as Lv,
      question: T(r`Khi cân bằng một phương trình phản ứng hoá học, các phương trình của hệ được lập dựa trên điều kiện nào?`, r`When balancing a chemical reaction equation, the equations of the system are based on which condition?`),
      options: [
        T(r`Tổng hệ số hai vế bằng nhau`, r`The sums of coefficients on both sides are equal`),
        T(r`Số phân tử mỗi chất bằng nhau`, r`Each substance has the same number of molecules`),
        T(r`Số nguyên tử của mỗi nguyên tố ở hai vế bằng nhau`, r`The number of atoms of each element is the same on both sides`),
        T(r`Mỗi hệ số đều bằng $1$`, r`Every coefficient equals $1$`),
      ],
      correctIndex: 2,
      explanation: T(
        r`Mỗi nguyên tố cho một phương trình: số nguyên tử của nguyên tố đó ở vế trái bằng ở vế phải.`,
        r`Each element gives one equation: its number of atoms on the left equals that on the right.`
      ),
    },
    {
      id: 'mcq-4', lv: 'th' as Lv,
      question: T(
        r`Cân bằng $\mathrm{N_2 + H_2 \to NH_3}$ dạng $x\,\mathrm{N_2} + y\,\mathrm{H_2} \to z\,\mathrm{NH_3}$ với các hệ số nguyên dương nhỏ nhất. Bộ $(x; y; z)$ là:`,
        r`Balance $\mathrm{N_2 + H_2 \to NH_3}$ in the form $x\,\mathrm{N_2} + y\,\mathrm{H_2} \to z\,\mathrm{NH_3}$ with the smallest positive integer coefficients. The triple $(x; y; z)$ is:`
      ),
      options: [
        T(r`$(1; 2; 3)$`, r`$(1; 2; 3)$`),
        T(r`$(2; 3; 1)$`, r`$(2; 3; 1)$`),
        T(r`$(1; 1; 2)$`, r`$(1; 1; 2)$`),
        T(r`$(1; 3; 2)$`, r`$(1; 3; 2)$`),
      ],
      correctIndex: 3,
      explanation: T(
        r`Nitrogen: $2x = z$; hydrogen: $2y = 3z$. Chọn $x = 1$: $z = 2$, $y = 3$. Phương trình: $\mathrm{N_2 + 3H_2 \to 2NH_3}$.`,
        r`Nitrogen: $2x = z$; hydrogen: $2y = 3z$. Choose $x = 1$: $z = 2$, $y = 3$. Equation: $\mathrm{N_2 + 3H_2 \to 2NH_3}$.`
      ),
    },
    {
      id: 'mcq-5', lv: 'th' as Lv,
      question: T(
        r`Cho $Q_{S_1} = -50 + 3x$ và $Q_{D_1} = 100 - x + 2y - z$. Phương trình cân bằng $Q_{S_1} = Q_{D_1}$ thu gọn thành:`,
        r`Given $Q_{S_1} = -50 + 3x$ and $Q_{D_1} = 100 - x + 2y - z$. The equilibrium equation $Q_{S_1} = Q_{D_1}$ simplifies to:`
      ),
      options: [
        T(r`$4x - 2y + z = 150$`, r`$4x - 2y + z = 150$`),
        T(r`$2x - 2y + z = 150$`, r`$2x - 2y + z = 150$`),
        T(r`$4x + 2y - z = 150$`, r`$4x + 2y - z = 150$`),
        T(r`$4x - 2y + z = 50$`, r`$4x - 2y + z = 50$`),
      ],
      correctIndex: 0,
      explanation: T(
        r`$-50 + 3x = 100 - x + 2y - z$ nên $3x + x - 2y + z = 100 + 50$, tức $4x - 2y + z = 150$.`,
        r`$-50 + 3x = 100 - x + 2y - z$ gives $3x + x - 2y + z = 100 + 50$, i.e. $4x - 2y + z = 150$.`
      ),
    },
    {
      id: 'mcq-6', lv: 'th' as Lv,
      question: T(
        r`Trong mạch điện ở Ví dụ 4 ($R_1$ nối tiếp với $R_2$ và $R_3$ song song), phương trình $R_2I_2 - R_3I_3 = 0$ thể hiện điều gì?`,
        r`In the circuit of Example 4 ($R_1$ in series with $R_2$ and $R_3$ in parallel), what does the equation $R_2I_2 - R_3I_3 = 0$ express?`
      ),
      options: [
        T(r`Dòng mạch chính bằng tổng hai dòng mạch rẽ`, r`The main current equals the sum of the two branch currents`),
        T(r`Hai mạch rẽ song song có cùng hiệu điện thế`, r`The two parallel branches have the same voltage`),
        T(r`Tổng điện trở của mạch bằng $0$`, r`The total resistance of the circuit is $0$`),
        T(r`Hiệu điện thế giữa hai đầu $R_1$ bằng $U$`, r`The voltage across $R_1$ equals $U$`),
      ],
      correctIndex: 1,
      explanation: T(
        r`$R_2I_2 = R_3I_3$: hiệu điện thế trên $R_2$ bằng trên $R_3$ vì hai điện trở mắc song song.`,
        r`$R_2I_2 = R_3I_3$: the voltage across $R_2$ equals that across $R_3$ because the two resistors are in parallel.`
      ),
    },
  ],

  // PHẦN II – Đúng/Sai (2 câu × 4 ý): tf-1 thông hiểu, tf-2 vận dụng
  trueFalse: [
    {
      id: 'tf-1', lv: 'th' as Lv,
      stem: T(
        r`Cân bằng phản ứng $\mathrm{C_3H_8 + O_2 \to CO_2 + H_2O}$ dạng $x\,\mathrm{C_3H_8} + y\,\mathrm{O_2} \to z\,\mathrm{CO_2} + t\,\mathrm{H_2O}$. Xét tính đúng sai của các khẳng định sau:`,
        r`Balance $\mathrm{C_3H_8 + O_2 \to CO_2 + H_2O}$ in the form $x\,\mathrm{C_3H_8} + y\,\mathrm{O_2} \to z\,\mathrm{CO_2} + t\,\mathrm{H_2O}$. Decide whether each statement is true or false:`
      ),
      statements: [
        {
          text: T(r`Phương trình theo số nguyên tử carbon là $x = 3z$.`, r`The equation for carbon atoms is $x = 3z$.`), isTrue: false,
          explanation: T(
            r`Carbon ở vế trái là $3x$, vế phải là $z$ nên phương trình là $3x = z$ (không phải $x = 3z$).`,
            r`Carbon on the left is $3x$ and on the right is $z$, so the equation is $3x = z$ (not $x = 3z$).`
          ),
        },
        {
          text: T(r`Phương trình theo số nguyên tử hydrogen là $8x = 2t$.`, r`The equation for hydrogen atoms is $8x = 2t$.`), isTrue: true,
          explanation: T(
            r`Hydrogen ở vế trái là $8x$, vế phải là $2t$, suy ra $t = 4x$.`,
            r`Hydrogen on the left is $8x$ and on the right is $2t$, so $t = 4x$.`
          ),
        },
        {
          text: T(r`Phương trình theo số nguyên tử oxygen là $2y = 2z + t$.`, r`The equation for oxygen atoms is $2y = 2z + t$.`), isTrue: true,
          explanation: T(
            r`Oxygen ở vế trái là $2y$; vế phải có $2z$ (từ $\mathrm{CO_2}$) cộng $t$ (từ $\mathrm{H_2O}$).`,
            r`Oxygen on the left is $2y$; on the right there is $2z$ (from $\mathrm{CO_2}$) plus $t$ (from $\mathrm{H_2O}$).`
          ),
        },
        {
          text: T(r`Phương trình cân bằng là $\mathrm{C_3H_8 + 4O_2 \to 3CO_2 + 4H_2O}$.`, r`The balanced equation is $\mathrm{C_3H_8 + 4O_2 \to 3CO_2 + 4H_2O}$.`), isTrue: false,
          explanation: T(
            r`Chọn $x = 1$: $z = 3$, $t = 4$, $2y = 6 + 4 = 10$ nên $y = 5$. Phương trình đúng là $\mathrm{C_3H_8 + 5O_2 \to 3CO_2 + 4H_2O}$ (với $4\mathrm{O_2}$ vế trái chỉ có $8$ nguyên tử oxygen, vế phải có $10$).`,
            r`Choose $x = 1$: $z = 3$, $t = 4$, $2y = 6 + 4 = 10$ so $y = 5$. The correct equation is $\mathrm{C_3H_8 + 5O_2 \to 3CO_2 + 4H_2O}$ (with $4\mathrm{O_2}$ the left has only $8$ oxygen atoms while the right has $10$).`
          ),
        },
      ],
    },
    {
      id: 'tf-2', lv: 'vd' as Lv,
      stem: T(
        r`Cho đoạn mạch như Hình 1.1 ($R_1$ nối tiếp với $R_2$ và $R_3$ song song) với $R_1 = 10\ \Omega$, $R_2 = 20\ \Omega$, $R_3 = 30\ \Omega$ và hiệu điện thế hai đầu đoạn mạch $U = 55\ \text{V}$. Gọi $I_1$ là cường độ dòng điện mạch chính, $I_2$ và $I_3$ là cường độ dòng điện hai mạch rẽ. Xét tính đúng sai của các khẳng định sau:`,
        r`Consider the circuit of Figure 1.1 ($R_1$ in series with $R_2$ and $R_3$ in parallel) with $R_1 = 10\ \Omega$, $R_2 = 20\ \Omega$, $R_3 = 30\ \Omega$ and voltage across the circuit $U = 55\ \text{V}$. Let $I_1$ be the main current and $I_2$, $I_3$ the branch currents. Decide whether each statement is true or false:`
      ),
      statements: [
        {
          text: T(r`Ta lập được hệ $I_1 - I_2 - I_3 = 0$; $10I_1 + 20I_2 = 55$; $20I_2 - 30I_3 = 0$.`, r`We can set up the system $I_1 - I_2 - I_3 = 0$; $10I_1 + 20I_2 = 55$; $20I_2 - 30I_3 = 0$.`), isTrue: true,
          explanation: T(
            r`Dòng mạch chính bằng tổng dòng mạch rẽ; $R_1I_1 + R_2I_2 = U$; hai mạch rẽ cùng hiệu điện thế: $R_2I_2 = R_3I_3$.`,
            r`Main current equals the sum of branch currents; $R_1I_1 + R_2I_2 = U$; the two branches have equal voltage: $R_2I_2 = R_3I_3$.`
          ),
        },
        {
          text: T(r`Cường độ dòng điện mạch chính là $I_1 = 2\ \text{A}$.`, r`The main current is $I_1 = 2\ \text{A}$.`), isTrue: false,
          explanation: T(
            r`Giải hệ được $I_1 = 2{,}5\ \text{A}$, $I_2 = 1{,}5\ \text{A}$, $I_3 = 1\ \text{A}$.`,
            r`Solving gives $I_1 = 2.5\ \text{A}$, $I_2 = 1.5\ \text{A}$, $I_3 = 1\ \text{A}$.`
          ),
        },
        {
          text: T(r`Hiệu điện thế giữa hai đầu $R_2$ bằng $40\ \text{V}$.`, r`The voltage across $R_2$ is $40\ \text{V}$.`), isTrue: false,
          explanation: T(
            r`$R_2I_2 = 20 \cdot 1{,}5 = 30\ \text{V}$ (và $R_3I_3 = 30 \cdot 1 = 30\ \text{V}$).`,
            r`$R_2I_2 = 20 \cdot 1.5 = 30\ \text{V}$ (and $R_3I_3 = 30 \cdot 1 = 30\ \text{V}$).`
          ),
        },
        {
          text: T(r`Cường độ dòng điện qua $R_3$ là $I_3 = 1\ \text{A}$.`, r`The current through $R_3$ is $I_3 = 1\ \text{A}$.`), isTrue: true,
          explanation: T(
            r`Từ $20I_2 = 30I_3$ có $I_2 = 1{,}5I_3$ và $I_1 = 2{,}5I_3$; thế vào $10I_1 + 20I_2 = 55$: $25I_3 + 30I_3 = 55$ nên $I_3 = 1$.`,
            r`From $20I_2 = 30I_3$, $I_2 = 1.5I_3$ and $I_1 = 2.5I_3$; substitute into $10I_1 + 20I_2 = 55$: $25I_3 + 30I_3 = 55$, so $I_3 = 1$.`
          ),
        },
      ],
    },
  ],

  // PHẦN III – Trả lời ngắn (4 câu: 2 thông hiểu + 2 vận dụng)
  shortAnswer: [
    {
      id: 'sa-1', lv: 'th' as Lv,
      question: T(
        r`Cân bằng $\mathrm{Al + O_2 \to Al_2O_3}$ dạng $x\,\mathrm{Al} + y\,\mathrm{O_2} \to z\,\mathrm{Al_2O_3}$ với các hệ số nguyên dương nhỏ nhất. Tính $x + y + z$.`,
        r`Balance $\mathrm{Al + O_2 \to Al_2O_3}$ in the form $x\,\mathrm{Al} + y\,\mathrm{O_2} \to z\,\mathrm{Al_2O_3}$ with the smallest positive integer coefficients. Find $x + y + z$.`
      ),
      answer: '9', acceptedAnswers: ['9'],
      explanation: T(
        r`Aluminium: $x = 2z$; oxygen: $2y = 3z$. Chọn $z = 2$: $x = 4$, $y = 3$. Phương trình $\mathrm{4Al + 3O_2 \to 2Al_2O_3}$ nên $x + y + z = 4 + 3 + 2 = 9$.`,
        r`Aluminium: $x = 2z$; oxygen: $2y = 3z$. Choose $z = 2$: $x = 4$, $y = 3$. Equation $\mathrm{4Al + 3O_2 \to 2Al_2O_3}$, so $x + y + z = 4 + 3 + 2 = 9$.`
      ),
    },
    {
      id: 'sa-2', lv: 'th' as Lv,
      question: T(
        r`Hệ cân bằng cung – cầu thu gọn là ${sv([[2, -1, 0, 0], [1, 1, -1, 0], [0, 1, 1, 25]])} Tìm giá $z$ (nghìn đồng/kg).`,
        r`The reduced supply–demand equilibrium system is ${se([[2, -1, 0, 0], [1, 1, -1, 0], [0, 1, 1, 25]])} Find the price $z$ (thousand VND/kg).`
      ),
      answer: '15', acceptedAnswers: ['15'],
      explanation: T(
        r`Từ phương trình đầu $y = 2x$. Phương trình hai: $z = x + y = 3x$. Phương trình ba: $y + z = 2x + 3x = 5x = 25$ nên $x = 5$, $y = 10$, $z = 15$.`,
        r`From the first equation $y = 2x$. Second equation: $z = x + y = 3x$. Third equation: $y + z = 2x + 3x = 5x = 25$, so $x = 5$, $y = 10$, $z = 15$.`
      ),
    },
    {
      id: 'sa-3', lv: 'vd' as Lv,
      question: T(
        r`Cho $Q_{S_1} = -5 + 2x$; $Q_{D_1} = 95 - 3x - y - z$; $Q_{S_2} = -10 + y$; $Q_{D_2} = 70 - x - y - z$; $Q_{S_3} = -20 + z$; $Q_{D_3} = 40 - x - y$. Hệ cân bằng cung – cầu có nghiệm duy nhất $(x; y; z)$. Tìm giá $z$ (nghìn đồng/kg).`,
        r`Given $Q_{S_1} = -5 + 2x$; $Q_{D_1} = 95 - 3x - y - z$; $Q_{S_2} = -10 + y$; $Q_{D_2} = 70 - x - y - z$; $Q_{S_3} = -20 + z$; $Q_{D_3} = 40 - x - y$. The supply–demand equilibrium system has a unique solution $(x; y; z)$. Find the price $z$ (thousand VND/kg).`
      ),
      answer: '30', acceptedAnswers: ['30'],
      explanation: T(
        r`Cho $Q_{S_i} = Q_{D_i}$: $5x + y + z = 100$; $x + 2y + z = 80$; $x + y + z = 60$. Lấy phương trình một trừ phương trình ba: $4x = 40$ nên $x = 10$; phương trình hai trừ phương trình ba: $y = 20$; suy ra $z = 60 - 10 - 20 = 30$.`,
        r`Setting $Q_{S_i} = Q_{D_i}$: $5x + y + z = 100$; $x + 2y + z = 80$; $x + y + z = 60$. Equation one minus equation three: $4x = 40$, so $x = 10$; equation two minus equation three: $y = 20$; hence $z = 60 - 10 - 20 = 30$.`
      ),
    },
    {
      id: 'sa-4', lv: 'vd' as Lv,
      question: T(
        r`Một khu vườn $1$ ha trồng ba loại cây: xoài, cam và bưởi với tổng cộng $5\,000$ cây. Số cây xoài bằng $25\%$ tổng số cây cam và cây bưởi. Mỗi cây xoài cho $50$ kg quả, cây cam $30$ kg, cây bưởi $40$ kg mỗi vụ và tổng sản lượng là $175\,000$ kg. Hỏi khu vườn có bao nhiêu cây cam?`,
        r`A $1$ ha orchard grows three kinds of trees: mango, orange and pomelo, $5{,}000$ trees in total. The number of mango trees equals $25\%$ of the total number of orange and pomelo trees. Each mango tree yields $50$ kg of fruit, each orange tree $30$ kg and each pomelo tree $40$ kg per season, and the total yield is $175{,}000$ kg. How many orange trees does the orchard have?`
      ),
      answer: '3500', acceptedAnswers: ['3500'],
      explanation: T(
        r`Gọi $x, y, z$ là số cây xoài, cam, bưởi: $x + y + z = 5000$; $x = 0{,}25(y + z)$ hay $x - 0{,}25y - 0{,}25z = 0$; $50x + 30y + 40z = 175\,000$. Từ hai phương trình đầu: $x = 1000$, $y + z = 4000$. Thế vào phương trình ba: $30y + 40z = 125\,000$, tức $3y + 4z = 12\,500$; với $y = 4000 - z$ được $z = 500$ và $y = 3500$.`,
        r`Let $x, y, z$ be the numbers of mango, orange and pomelo trees: $x + y + z = 5000$; $x = 0.25(y + z)$, i.e. $x - 0.25y - 0.25z = 0$; $50x + 30y + 40z = 175{,}000$. From the first two equations: $x = 1000$, $y + z = 4000$. Substitute into the third: $30y + 40z = 125{,}000$, i.e. $3y + 4z = 12{,}500$; with $y = 4000 - z$ we get $z = 500$ and $y = 3500$.`
      ),
    },
  ],
};

// ---------------------------------------------------------------------
// 7. NGỮ CẢNH CHO GIA SƯ AI (Tab 5)
// ---------------------------------------------------------------------
export const TUTOR_CONTEXT = {
  scope: T(
    'Toán 10 – Chuyên đề học tập – Kết nối tri thức với cuộc sống – Chuyên đề 1, Bài 2 Ứng dụng của hệ phương trình bậc nhất ba ẩn (tr.15–22): giải bài toán bằng cách lập hệ (sinh học: gà giống, rừng ngập mặn); cân bằng phương trình phản ứng hoá học; mạch điện; cân bằng cung – cầu (hàm cung, hàm cầu); mô hình kinh tế Leontief (đọc thêm).',
    'Grade 10 Mathematics – Study Topics – Knowledge Connects with Life – Topic 1, Lesson 2 Applications of Systems of Linear Equations in Three Unknowns (pp.15–22): solving problems by setting up a system (biology: breeding chickens, mangrove forest); balancing chemical reaction equations; electric circuits; supply–demand equilibrium (supply and demand functions); the Leontief economic model (further reading).'
  ),
  outOfScopeNote: T(
    'Nếu câu hỏi đòi hỏi kiến thức Hoá học, Vật lí hay Kinh tế ngoài những gì có trong bài (ví dụ định luật Kirchhoff tổng quát, cân bằng phản ứng oxi hoá – khử, mô hình kinh tế vĩ mô), hãy nói rõ đó là kiến thức mở rộng và quay lại phần hệ phương trình bậc nhất.',
    'If a question requires chemistry, physics or economics knowledge beyond the lesson (for example general Kirchhoff laws, redox balancing, macroeconomic models), say clearly that it is extension knowledge and return to the linear-system part.'
  ),
};
