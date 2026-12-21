export const SELLER_LEGAL_VERSION = '2026-12-v1';

const terms = [
  ['1. Phạm vi và tài khoản', 'Điều khoản áp dụng cho cá nhân và doanh nghiệp đăng ký bán hàng trên VietCraft. Người đăng ký phải có quyền đại diện hợp pháp, cung cấp thông tin chính xác và cập nhật khi có thay đổi. VietCraft xét duyệt hồ sơ trước khi mở quyền bán hàng.'],
  ['2. Hàng hóa và nội dung đăng bán', 'Người bán chịu trách nhiệm về nguồn gốc, chất lượng, thông tin, hình ảnh và quyền sở hữu trí tuệ của hàng hóa, kể cả sản phẩm in theo yêu cầu. Không đăng hàng cấm, hàng giả, hàng không rõ nguồn gốc hoặc nội dung gây nhầm lẫn. Với hàng kinh doanh có điều kiện, người bán phải đáp ứng điều kiện áp dụng.'],
  ['3. Đơn hàng và quyền người mua', 'Người bán phải xác nhận, chuẩn bị và giao hàng theo thông tin đã công bố, cung cấp chứng từ theo quy định và phối hợp giải quyết yêu cầu hủy, đổi trả, hoàn tiền, bảo hành và khiếu nại theo chính sách áp dụng cho từng đơn. Người bán được xem thông tin đơn cần thiết và phản hồi yêu cầu xử lý.'],
  ['4. Phí và đối soát', 'Phí nền tảng, hoa hồng và các khoản liên quan được xác định theo biểu phí và chi tiết giao dịch hiển thị trên VietCraft. Doanh thu được đối soát theo trạng thái đơn hàng, các khoản hoàn trả và điều chỉnh liên quan. Người bán có thể xem chi tiết đối soát và đề nghị kiểm tra khi có chênh lệch. Việc chi trả thực hiện tới tài khoản ngân hàng đã đăng ký.'],
  ['5. Trách nhiệm của VietCraft', 'VietCraft cung cấp công cụ đăng bán, quản lý đơn và đối soát, công bố quy định áp dụng, tiếp nhận phản ánh và phối hợp xử lý tranh chấp. VietCraft có thể yêu cầu bổ sung thông tin hoặc tạm ẩn nội dung có dấu hiệu vi phạm trong phạm vi pháp luật và quy định nền tảng.'],
  ['6. Khiếu nại và xử lý vi phạm', 'Người bán có thể gửi khiếu nại qua biểu mẫu trên trang Điều khoản người bán. Khi phát sinh tranh chấp đơn hàng, các bên cần cung cấp mã đơn và chứng từ liên quan. VietCraft xem xét thông tin, thông báo kết quả và cho phép người bán giải trình theo quy định áp dụng. Các bên có quyền sử dụng cơ chế giải quyết tranh chấp theo pháp luật.'],
  ['7. Thay đổi và chấm dứt', 'VietCraft công bố phiên bản điều khoản mới và thời điểm áp dụng khi có thay đổi. Người bán có thể ngừng bán theo quy trình của nền tảng sau khi hoàn tất các nghĩa vụ đơn hàng và đối soát còn tồn tại. Các quyền và nghĩa vụ phát sinh trước khi chấm dứt được giải quyết theo quy định áp dụng.'],
];

const privacy = [
  ['Dữ liệu và mục đích', 'VietCraft xử lý họ tên, thông tin liên hệ, số và ảnh giấy tờ định danh, thông tin doanh nghiệp, mã số thuế, tài khoản ngân hàng, địa chỉ lấy hàng và thông tin xác nhận để xét duyệt người bán, vận hành gian hàng, thanh toán, giải quyết khiếu nại và thực hiện nghĩa vụ pháp luật. Kết quả đọc giấy tờ có thể được dùng để hỗ trợ đối chiếu hồ sơ.'],
  ['Bên tiếp nhận', 'Dữ liệu được sử dụng bởi nhân sự có nhiệm vụ xét duyệt và vận hành. Nhà cung cấp dịch vụ lưu trữ, nhận dạng giấy tờ hoặc thanh toán có thể xử lý phần dữ liệu cần thiết để cung cấp dịch vụ tương ứng. Thông tin có thể được cung cấp cho cơ quan có thẩm quyền theo yêu cầu hợp pháp. Việc xử lý ngoài Việt Nam, nếu có, cần tuân thủ quy định áp dụng.'],
  ['Thời gian lưu giữ', 'Dữ liệu được lưu trong thời gian cần thiết cho mục đích xử lý, việc thực hiện giao dịch và các nghĩa vụ lưu giữ theo pháp luật. Ảnh định danh có thể được xóa theo chính sách lưu giữ sau xét duyệt. Yêu cầu xóa được xem xét cùng các nghĩa vụ lưu giữ còn hiệu lực.'],
  ['Quyền của bạn', 'Bạn có thể yêu cầu xem, cập nhật, hạn chế xử lý, rút lại sự đồng ý hoặc xóa dữ liệu theo quy định và các ngoại lệ pháp luật. Việc rút lại dữ liệu cần cho xác minh có thể khiến VietCraft không thể tiếp tục xét duyệt hoặc cung cấp dịch vụ bán hàng. Hãy gửi yêu cầu qua biểu mẫu trên trang Điều khoản người bán.'],
];

export const legalSources = [
  { label: 'Luật Thương mại điện tử 122/2025/QH15', url: 'https://vanban.chinhphu.vn/?docid=216503&pageid=27160' },
  { label: 'Nghị định 248/2026/NĐ-CP', url: 'https://vanban.chinhphu.vn/?docid=218747&pageid=27160' },
  { label: 'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15', url: 'https://vanban.chinhphu.vn/?docid=214590&pageid=27160' },
  { label: 'Nghị định 356/2025/NĐ-CP', url: 'https://vanban.chinhphu.vn/?docid=216387&pageid=27160' },
  { label: 'Luật Giao dịch điện tử 20/2023/QH15', url: 'https://vanban.chinhphu.vn/?docid=208421&pageid=27160' },
];

export function SellerLegalContent({ kind }: { kind: 'terms' | 'privacy' }) {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-700">
      {(kind === 'terms' ? terms : privacy).map(([heading, body]) => (
        <section key={heading}>
          <h3 className="font-bold text-slate-900">{heading}</h3>
          <p>{body}</p>
        </section>
      ))}
    </div>
  );
}

export function SellerLegalSources() {
  return (
    <ul className="space-y-1 text-sm">
      {legalSources.map(source => (
        <li key={source.url}>
          <a className="text-emerald-700 underline" href={source.url} target="_blank" rel="noreferrer">{source.label}</a>
        </li>
      ))}
    </ul>
  );
}
